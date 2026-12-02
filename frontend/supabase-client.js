import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.4";

// These are public frontend credentials. Database access is protected by RLS.
export const SUPABASE_URL = "https://pytfzthdmoadxlpcnqoy.supabase.co";
export const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_dbEu_4ExxmI9gYI44zopxg_mGbi-BUz";
export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
});