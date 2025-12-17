import { NextRequest, NextResponse } from "next/server";

// POST /api/notify - Send notification/fee/alert via Telegram bot to users
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    
    // Forward the request to the bot's API server
    const botApiUrl = process.env.BOT_API_URL || "http://localhost:8000";
    console.log(`[NOTIFY] Forwarding to ${botApiUrl}/send-message`);
    console.log(`[NOTIFY] Payload:`, body);
    
    const response = await fetch(`${botApiUrl}/send-message`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });

    console.log(`[NOTIFY] Response status: ${response.status}`);

    if (!response.ok) {
      const errorText = await response.text();
      console.log(`[NOTIFY] Error response: ${errorText}`);
      return NextResponse.json(
        { error: `Bot API error: ${errorText}` },
        { status: response.status }
      );
    }

    const data = await response.json();
    console.log(`[NOTIFY] Success:`, data);
    return NextResponse.json(data);
  } catch (error: any) {
    console.error(`[NOTIFY] Error:`, error);
    return NextResponse.json(
      { error: error.message || "Failed to send notification" },
      { status: 500 }
    );
  }
}

