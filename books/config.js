// Accounts: readers can sign up to keep their place, bookmarks and settings on every device.
// Without these values the site still works and saves progress on each device only.
// Both values come from Supabase > Project Settings > API. The publishable key is meant to be
// public; the row rules in supabase.sql stop anyone reading another person's data.
export const CONFIG = {
  supabaseUrl: 'https://rkakcdecaetmzklzndtl.supabase.co',
  supabaseAnonKey: 'sb_publishable_A42d-9IZBxQSz_lSlBcMNA_vu8oPaXD'
};
