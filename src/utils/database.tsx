import { createClient } from '@supabase/supabase-js';
import { projectId, publicAnonKey } from './supabase/info';

const supabaseUrl = `https://${projectId}.supabase.co`;

export const supabase = createClient(supabaseUrl, publicAnonKey);

export const signInWithPassword = async (credentials: { email: string; password: string }) => {
  return await supabase.auth.signInWithPassword(credentials);
};

export const signUp = async (credentials: { 
  email: string; 
  password: string; 
  options?: { data?: Record<string, any> } 
}) => {
  return await supabase.auth.signUp(credentials);
};

export const signOut = async () => {
  return await supabase.auth.signOut();
};

export const getSession = async () => {
  return await supabase.auth.getSession();
};

export const getSupabase = () => {
  return supabase;
};