import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

// GET /api/conversations - Get list of all users with their latest message
export async function GET(req: NextRequest) {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    console.log("Conversations API called");

    if (!supabaseUrl || !supabaseKey) {
      return NextResponse.json(
        { error: "Missing Supabase configuration" },
        { status: 500 }
      );
    }

    const supabase = createClient(supabaseUrl, supabaseKey);

    // Fetch all users - simple query
    console.log("Fetching users...");
    const { data: users, error: usersError } = await supabase
      .from("users")
      .select("*");

    console.log("Users result:", {
      count: users?.length,
      hasError: !!usersError,
      errorMsg: usersError?.message,
    });

    if (usersError) {
      console.error("Supabase error:", usersError);
      return NextResponse.json(
        { error: `Database error: ${usersError.message}` },
        { status: 500 }
      );
    }

    if (!users || users.length === 0) {
      console.log("No users in database");
      return NextResponse.json({ conversations: [] });
    }

    // Simple mapping without async messages fetch for now
    const conversations = users.map((user: any) => ({
      id: user.id,
      name: user.name || user.full_name || "Unknown User",
      telegram_id: user.telegram_id,
      room_number: user.room_number,
      latest_message: "No messages yet",
      latest_message_time: user.created_at || new Date().toISOString(),
      latest_message_sender: null,
      unread: false,
    }));

    console.log("Returning conversations:", conversations.length);
    return NextResponse.json({ conversations });

  } catch (error: any) {
    console.error("Conversations endpoint error:", {
      message: error.message,
      name: error.name,
      code: error.code,
    });
    return NextResponse.json(
      { error: `Error: ${error.message}` },
      { status: 500 }
    );
  }
}