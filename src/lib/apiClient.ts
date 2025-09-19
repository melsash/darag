import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3001';
const TOKEN_KEY = 'dg_token';
const TOKEN_EXP_KEY = 'dg_token_exp';

export const apiClient = axios.create({
	baseURL: API_BASE,
	timeout: 15000,
});

apiClient.interceptors.request.use((config) => {
	try {
		const token = localStorage.getItem(TOKEN_KEY);
		const expStr = localStorage.getItem(TOKEN_EXP_KEY);
		if (expStr) {
			const expMs = parseInt(expStr, 10);
			if (Number.isFinite(expMs) && Date.now() >= expMs) {
				// Token expired, remove it
				localStorage.removeItem(TOKEN_KEY);
				localStorage.removeItem(TOKEN_EXP_KEY);
			}
		}
		if (token) {
			config.headers = config.headers || {};
			config.headers['Authorization'] = `Bearer ${token}`;
		}
	} catch {}
	return config;
});

apiClient.interceptors.response.use(
	(response) => response,
	(error) => Promise.reject(error)
);

export const setToken = (token: string | null, expiresAt?: number | null) => {
	try {
		if (token) {
			localStorage.setItem(TOKEN_KEY, token);
			if (typeof expiresAt === 'number') {
				localStorage.setItem(TOKEN_EXP_KEY, String(expiresAt));
			}
		} else {
			localStorage.removeItem(TOKEN_KEY);
			localStorage.removeItem(TOKEN_EXP_KEY);
		}
	} catch {}
};

export const getToken = (): string | null => {
	try { return localStorage.getItem(TOKEN_KEY); } catch { return null; }
};

export const getTokenExpiry = (): number | null => {
	try {
		const expStr = localStorage.getItem(TOKEN_EXP_KEY);
		const exp = expStr ? parseInt(expStr, 10) : NaN;
		return Number.isFinite(exp) ? exp : null;
	} catch { return null; }
};


