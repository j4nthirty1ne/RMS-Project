import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

// GET /api/debug - Debug endpoint to check database status
export async function GET(req: NextRequest) {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !supabaseKey) {
      return NextResponse.json(
        { error: "Missing Supabase configuration" },
        { status: 500 }
      );
    }

    const supabase = createClient(supabaseUrl, supabaseKey);

    // Check users table
    const { data: users, error: usersError } = await supabase
      .from("users")
      .select("*");

    // Check messages table
    const { data: messages, error: messagesError } = await supabase
      .from("messages")
      .select("*");

    return NextResponse.json({
      supabase_configured: true,
      users: {
        count: users?.length || 0,
        data: users || [],
        error: usersError?.message || null,
      },
      messages: {
        count: messages?.length || 0,
        error: messagesError?.message || null,
      },
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }
}
