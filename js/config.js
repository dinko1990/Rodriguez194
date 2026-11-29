// ---- Fill these two from Supabase → Project Settings → API ----
window.APP_CONFIG = {
  SUPABASE_URL: "https://wrpwwndetbucdrlukhkr.supabase.co",        // e.g. https://abcdxyz.supabase.co
  SUPABASE_ANON_KEY: "sb_publishable_2GK_tLuZRP03MnEb_Vb0iQ_jiJQ0Y5c",   // the public "anon" key (safe in the browser, RLS protects data)
  BUILDING_NAME: "Rodriguez 194",
  CITY: "Porto",
  // Places an issue can be about (what reporters see). Stored in English, shown translated.
  DOMAINS_PUBLIC: ["General", "Flat 1", "Flat 2", "Flat 3F", "Flat 3T", "Flat 4"],
  DOMAINS_ALL:    ["General", "Admin", "Flat 1", "Flat 2", "Flat 3F", "Flat 3T", "Flat 4"],
  CATEGORIES: ["plumbing", "electrical", "windows", "structure", "pests", "cleaning", "noise", "security", "other"],
  RELATIONS: ["tenant", "manager", "lawyer", "contractor", "visitor", "other"]
};
