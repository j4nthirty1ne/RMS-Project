import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "../../lib/supabase";


export async function GET() {
const { data, error } = await supabaseAdmin.from('users').select('*');
if (error) return NextResponse.json({ error: error.message }, { status: 500 });
return NextResponse.json(data);
}


export async function POST(req: NextRequest) {
const body = await req.json();
/* expected body: { full_name, telegram_id, room_number, floor, branch, phone } */
const { data, error } = await supabaseAdmin.from('users').insert([body]);
if (error) return NextResponse.json({ error: error.message }, { status: 500 });
return NextResponse.json(data, { status: 201 });
}