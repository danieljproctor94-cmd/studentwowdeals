import { createClient } from '@supabase/supabase-js';

const viteEnv = (import.meta as { env?: Record<string, string | undefined> }).env;

export const SUPABASE_URL =
  viteEnv?.VITE_SUPABASE_URL || 'https://eycenwdgvmwcmfwrwcmp.supabase.co';

export const SUPABASE_PUBLISHABLE_KEY =
  viteEnv?.VITE_SUPABASE_PUBLISHABLE_KEY ||
  'sb_publishable_DuyndFaHqauOMRrYxnWalQ_C3hH41H0';

// Do not let the primary auth client hijack the user's regular-email session
// when they return from clicking a 2-step student education email verification link.
const isStudentEmailConfirmCallback =
  typeof window !== 'undefined' &&
  window.location.pathname.toLowerCase().startsWith('/verify-student-email');

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: !isStudentEmailConfirmCallback,
  },
});

// Ephemeral client (no persisted session) used strictly to send & verify
// 2-step email OTP / confirmation links for a student's education email address
// without overwriting the student's primary regular-email login session.
export const studentVerifySupabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
    detectSessionInUrl: false,
    flowType: 'implicit',
    storageKey: 'swd-student-edu-verify-ephemeral',
  },
});
