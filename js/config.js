// Public configuration for the PIXEL PRESS Supabase project.
// Only the public anon / publishable key belongs here. NEVER the service_role key.
export const CONFIG = {
  SUPABASE_URL: "https://ucvlxqhbijnexlwngptr.supabase.co",
  SUPABASE_ANON_KEY: "sb_publishable_kBzNbwFmqMdRc_NZ-a9wvQ_urO9w2A-",
  PUBLIC_BUCKET: "pixelpress-public-assets",
};

// While the placeholders are still here the site runs in PREVIEW MODE with
// sample data (js/preview-data.js). Real keys switch preview mode off.
export const IS_PREVIEW = CONFIG.SUPABASE_URL.startsWith("YOUR_");
