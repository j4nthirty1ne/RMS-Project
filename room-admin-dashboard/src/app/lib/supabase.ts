import { createServerComponentClient } from "@supabase/auth-helpers-nextjs";
import { createClient } from "@supabase/supabase-js";


// Use service role key on server only (do NOT expose client-side)
const url = process.env.NEXT_PUBLIC_SUPABASE_URL as string;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY as string;


if (!url || !key) {
throw new Error("Missing Supabase environment variables");
}


export const supabaseAdmin = createClient(url, key, {
auth: { persistSession: false },
});