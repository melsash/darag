// Lightweight local auth utilities replacing Supabase for frontend usage

const TOKEN_KEY = 'dg_token';
const TOKEN_EXP_KEY = 'dg_token_exp'; // milliseconds
const API_BASE = import.meta.env.VITE_API_URL || `http://localhost:3001`;

type Session = {
  access_token: string;
  expires_at: number; // epoch seconds (compat only)
};

function setToken(token: string, expiresAtMs?: number) {
  try {
    const expMs = typeof expiresAtMs === 'number' && isFinite(expiresAtMs)
      ? expiresAtMs
      : Date.now() + 24 * 60 * 60 * 1000;
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(TOKEN_EXP_KEY, String(expMs));
  } catch {}
}

function getToken(): string | null {
  try {
    const token = localStorage.getItem(TOKEN_KEY);
    const expStr = localStorage.getItem(TOKEN_EXP_KEY);
    if (!token || !expStr) return null;
    const nowMs = Date.now();
    const expMs = parseInt(expStr, 10);
    if (Number.isFinite(expMs) && expMs > nowMs) return token;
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
  const expMs = expStr ? parseInt(expStr, 10) : (Date.now() + 3600 * 1000);
  const expires_at = Math.floor(expMs / 1000);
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
  const expiresAt = json?.data?.expiresAt || json?.expiresAt; // ms
  if (token) setToken(token, expiresAt);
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
  const expiresAt = json?.data?.expiresAt || json?.expiresAt; // ms
  if (token) setToken(token, expiresAt);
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