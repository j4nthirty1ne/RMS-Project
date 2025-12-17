import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "../../lib/supabase";

// GET /api/reports - fetch all reports
export async function GET() {
  try {
    const { data, error } = await supabaseAdmin.from('reports').select('*').order('created_at', { ascending: false });
    if (error) {
      console.error("Supabase error:", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    // Always return an array, even if empty
    return NextResponse.json(data || []);
  } catch (err: any) {
    console.error("API error:", err);
    return NextResponse.json({ error: err.message || "Internal server error" }, { status: 500 });
  }
}
