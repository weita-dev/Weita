// The website's own Supabase (not the portal's). Fill config.js with the
// weita-website project URL and its publishable key; until then the form shows
// but cannot send, and says so.
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.117.3/+esm';
const cfg = window.CLOUDBURST_CONFIG || {};
export const configured = Boolean(cfg.supabaseUrl && cfg.supabaseKey);
const db = configured ? createClient(cfg.supabaseUrl, cfg.supabaseKey) : null;
export async function api(fn, args = {}) {
  if (!db) throw new Error('not-open');
  const { data, error } = await db.schema('api').rpc(fn, args);
  if (error) throw error;
  return data;
}
