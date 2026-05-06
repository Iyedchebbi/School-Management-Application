import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || supabaseUrl.includes('placeholder') || supabaseUrl.includes('YOUR_SUPABASE_URL')) {
  console.warn('Supabase URL is missing or set to a placeholder. Please set NEXT_PUBLIC_SUPABASE_URL in your environment variables.');
}

if (!supabaseAnonKey || supabaseAnonKey.includes('placeholder') || supabaseAnonKey.includes('YOUR_SUPABASE_ANON_KEY')) {
  console.warn('Supabase Anon Key is missing or set to a placeholder. Please set NEXT_PUBLIC_SUPABASE_ANON_KEY in your environment variables.');
}

export const supabase = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseAnonKey || 'placeholder'
);
