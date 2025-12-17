import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || "";

// Validate credentials on startup
if (!supabaseUrl || supabaseUrl.includes("your-project")) {
  console.error("❌ Missing NEXT_PUBLIC_SUPABASE_URL in .env.local");
}
if (!supabaseServiceKey || supabaseServiceKey.includes("your")) {
  console.error("❌ Missing SUPABASE_SERVICE_ROLE_KEY in .env.local");
}

export const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});
