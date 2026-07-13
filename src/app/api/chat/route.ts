import { NextResponse } from "next/server";
import { addMessageToConversation, getConversationById, updateConversationSettings } from "@/lib/db";
import { generateAIChatCompletion } from "@/lib/ai";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { conversationId, content, provider, model, systemPrompt, apiKey } = body;

    if (!conversationId || !content) {
      return NextResponse.json(
        { error: "conversationId and content are required" },
        { status: 400 }
      );
    }

    // 1. Add user message to DB
    const userMessage = addMessageToConversation(conversationId, "user", content);

    // 2. Fetch full conversation history (including the user's latest message)
    const conversation = getConversationById(conversationId);
    if (!conversation) {
      return NextResponse.json({ error: "Conversation not found" }, { status: 404 });
    }

    // Fall back to stored conversation parameters if not provided in request
    const activeProvider = provider || conversation.provider;
    const activeModel = model || conversation.model;
    const activeSystemPrompt =
      systemPrompt !== undefined ? systemPrompt : conversation.systemPrompt;

    // Update conversation settings in DB (so list reflects latest provider and model settings)
    updateConversationSettings(conversationId, activeProvider, activeModel, activeSystemPrompt);

    try {
      // 3. Call AI with full conversation history (maintaining context)
      const responseText = await generateAIChatCompletion({
        provider: activeProvider,
        model: activeModel,
        messages: conversation.messages,
        systemPrompt: activeSystemPrompt,
        apiKey: apiKey,
      });

      // 4. Save AI response to DB
      const assistantMessage = addMessageToConversation(
        conversationId,
        "assistant",
        responseText
      );

      // Fetch the updated conversation (in case the title was auto-updated)
      const updatedConversation = getConversationById(conversationId);

      return NextResponse.json({
        userMessage,
        assistantMessage,
        conversation: updatedConversation,
      });
    } catch (aiError: any) {
      console.error("AI Generation Error:", aiError);
      return NextResponse.json(
        {
          error: aiError.message || "Failed to generate AI response",
          userMessage,
        },
        { status: 502 } // External service error
      );
    }
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
