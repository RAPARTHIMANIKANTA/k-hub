import { NextResponse } from "next/server";
import { getConversations, createConversation } from "@/lib/db";

export async function GET() {
  try {
    const list = getConversations();
    return NextResponse.json(list);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { provider, model, systemPrompt } = body;
    const newChat = createConversation(
      provider || "gemini",
      model || "gemini-1.5-flash",
      systemPrompt
    );
    return NextResponse.json(newChat);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
