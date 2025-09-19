// Lightweight local auth utilities replacing Supabase for frontend usage

const TOKEN_KEY = 'dg_jwt_token';
const TOKEN_EXP_KEY = 'dg_jwt_expires';
const API_BASE = import.meta.env.VITE_API_URL || `http://localhost:3001`;

type Session = {
  access_token: string;
  expires_at: number; // epoch seconds
};

function setToken(token: string, ttlSeconds: number = 24 * 60 * 60) {
  try {
    const expiresAt = Math.floor(Date.now() / 1000) + ttlSeconds;
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(TOKEN_EXP_KEY, String(expiresAt));
  } catch {}
}

function getToken(): string | null {
  try {
    const token = localStorage.getItem(TOKEN_KEY);
    const expStr = localStorage.getItem(TOKEN_EXP_KEY);
    if (!token || !expStr) return null;
    const now = Math.floor(Date.now() / 1000);
    const expiresAt = parseInt(expStr, 10);
    if (Number.isFinite(expiresAt) && expiresAt > now) return token;
    // expired
    clearToken();
    return null;
  } catch {
    return null;
  }
}

function clearToken() {
  try {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(TOKEN_EXP_KEY);
  } catch {}
}

function getLocalSession(): Session | null {
  const token = getToken();
  if (!token) return null;
  const expStr = localStorage.getItem(TOKEN_EXP_KEY);
  const expires_at = expStr ? parseInt(expStr, 10) : Math.floor(Date.now() / 1000) + 3600;
  return { access_token: token, expires_at };
}

export const signInWithPassword = async (credentials: { email: string; password: string }) => {
  const resp = await fetch(`${API_BASE}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(credentials)
  });
  if (!resp.ok) {
    const text = await resp.text();
    throw new Error(text || 'Login failed');
  }
  const json = await resp.json();
  const token = json?.data?.token || json?.token;
  if (token) setToken(token);
  return { data: { session: getLocalSession() }, error: null } as const;
};

export const signUp = async (credentials: { 
  email: string; 
  password: string; 
  options?: { data?: Record<string, any> } 
}) => {
  const body = { email: credentials.email, password: credentials.password, name: credentials.options?.data?.name, school: credentials.options?.data?.school };
  const resp = await fetch(`${API_BASE}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  if (!resp.ok) {
    const text = await resp.text();
    throw new Error(text || 'Register failed');
  }
  const json = await resp.json();
  const token = json?.data?.token || json?.token;
  if (token) setToken(token);
  return { data: { session: getLocalSession() }, error: null } as const;
};

export const signOut = async () => {
  clearToken();
  return { error: null } as const;
};

export const getSession = async () => {
  return { data: { session: getLocalSession() }, error: null } as const;
};

// Minimal compatibility shim to avoid breaking imports
export const supabase = {
  auth: {
    onAuthStateChange: (cb: (event: string, session: Session | null) => void) => {
      // No-op subscription; caller may unsubscribe
      return { data: { subscription: { unsubscribe() {} } } } as any;
    },
    refreshSession: async () => ({ data: { session: getLocalSession() }, error: null }),
    getSession: async () => ({ data: { session: getLocalSession() }, error: null }),
    signOut: async () => ({ error: null })
  }
} as const;

export const getSupabase = () => supabase;