import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "../../lib/supabase";


export async function GET() {
const { data, error } = await supabaseAdmin.from('bills').select('*');
if (error) return NextResponse.json({ error: error.message }, { status: 500 });
return NextResponse.json(data);
}


export async function POST(req: NextRequest) {
const body = await req.json();
/* expected body: { user_id, type, amount, period } */
const { data, error } = await supabaseAdmin.from('bills').insert([body]);
if (error) return NextResponse.json({ error: error.message }, { status: 500 });


// Optionally, call notify endpoint or external webhook to inform the user
return NextResponse.json(data, { status: 201 });
}