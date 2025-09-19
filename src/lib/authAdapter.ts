import { apiClient, setToken, getToken } from './apiClient';

type Credentials = { email: string; password: string; options?: { data?: Record<string, any> } };

const TOKEN_KEY = 'dg_token';

export const authAdapter = {
	auth: {
		async signInWithPassword(credentials: { email: string; password: string }) {
			const resp = await apiClient.post('/api/auth/login', {
				email: credentials.email,
				password: credentials.password,
			});
			const token = resp.data?.data?.token || resp.data?.token;
			const expiresAt = resp.data?.data?.expiresAt || resp.data?.expiresAt;
			if (token) setToken(token, expiresAt ?? undefined);
			return { data: { session: token ? { access_token: token, expires_at: Math.floor((expiresAt ?? 0) / 1000) } : null }, error: null } as const;
		},

		async signUp(credentials: Credentials) {
			const body: any = { email: credentials.email, password: credentials.password };
			if (credentials.options?.data?.name) body.name = credentials.options.data.name;
			if (credentials.options?.data?.school) body.school = credentials.options.data.school;
			const resp = await apiClient.post('/api/auth/register', body);
			const token = resp.data?.data?.token || resp.data?.token;
			const expiresAt = resp.data?.data?.expiresAt || resp.data?.expiresAt;
			if (token) setToken(token, expiresAt ?? undefined);
			return { data: { session: token ? { access_token: token, expires_at: Math.floor((expiresAt ?? 0) / 1000) } : null }, error: null } as const;
		},

		async signOut() {
			setToken(null);
			return { error: null } as const;
		},

		async getSession() {
			const token = getToken();
			if (!token) return { data: { session: null }, error: null } as const;
			try {
				const resp = await apiClient.get('/api/auth/profile');
				if (resp.status === 200 && (resp.data?.success || resp.data?.data)) {
					return { data: { session: { access_token: token } }, error: null } as const;
				}
			} catch {}
			// invalid token
			setToken(null);
			return { data: { session: null }, error: null } as const;
		},

		onAuthStateChange(cb: (event: string, session: any) => void) {
			// Minimal shim: immediately emit current session; no real subscription
			const token = getToken();
			cb('INITIAL', token ? { access_token: token } : null);
			return { data: { subscription: { unsubscribe() {} } } } as any;
		},
	},
};

export type AuthAdapter = typeof authAdapter;


