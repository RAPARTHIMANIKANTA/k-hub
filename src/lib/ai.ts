import { GoogleGenerativeAI } from "@google/generative-ai";
import OpenAI from "openai";
import { Message } from "@/types/chat";

// Bypass SSL revocation check failures (common on Windows developer environments) in development
if (process.env.NODE_ENV === "development") {
  process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";
}

function sanitizeMessages(messages: Message[]): Message[] {
  const result: Message[] = [];
  for (const m of messages) {
    if (m.role === "system") continue;
    if (!m.content.trim()) continue;

    if (result.length > 0 && result[result.length - 1].role === m.role) {
      result[result.length - 1] = {
        ...result[result.length - 1],
        content: result[result.length - 1].content + "\n" + m.content,
      };
    } else {
      result.push({ ...m });
    }
  }
  return result;
}

export async function generateAIChatCompletion({
  provider,
  model,
  messages,
  systemPrompt,
  apiKey,
}: {
  provider: "gemini" | "groq";
  model: string;
  messages: Message[];
  systemPrompt?: string;
  apiKey?: string;
}): Promise<string> {
  const resolvedKey = apiKey || getEnvApiKey(provider);

  if (!resolvedKey) {
    throw new Error(
      `API key for ${provider.toUpperCase()} is missing. Please set it in Settings (UI) or the server's .env file.`
    );
  }

  const sanitized = sanitizeMessages(messages);

  if (provider === "gemini") {
    const genAI = new GoogleGenerativeAI(resolvedKey);
    const geminiModel = genAI.getGenerativeModel({
      model: model || "gemini-1.5-flash",
      systemInstruction: systemPrompt,
    });

    // Format chat history for Gemini (strictly alternating roles)
    const history = sanitized.map((m) => ({
      role: m.role === "user" ? ("user" as const) : ("model" as const),
      parts: [{ text: m.content }],
    }));

    // Start a chat session using past messages except the last one
    const chat = geminiModel.startChat({
      history: history.slice(0, -1),
    });

    const lastMessage = history[history.length - 1];
    if (!lastMessage) {
      throw new Error("No message history to process");
    }

    const result = await chat.sendMessage(lastMessage.parts[0].text);
    const response = await result.response;
    return response.text();
  }


  if (provider === "groq") {
    const groq = new OpenAI({
      apiKey: resolvedKey,
      baseURL: "https://api.groq.com/openai/v1",
    });
    const formattedMessages: OpenAI.Chat.ChatCompletionMessageParam[] = [];

    if (systemPrompt) {
      formattedMessages.push({ role: "system", content: systemPrompt });
    }

    formattedMessages.push(
      ...sanitized.map((m) => ({
        role: m.role === "user" ? ("user" as const) : ("assistant" as const),
        content: m.content,
      }))
    );

    const completion = await groq.chat.completions.create({
      model: model || "llama-3.1-8b-instant",
      messages: formattedMessages,
    });

    return completion.choices[0]?.message?.content || "";
  }

  throw new Error(`Unsupported provider: ${provider}`);
}

function getEnvApiKey(provider: "gemini" | "groq"): string | undefined {
  switch (provider) {
    case "gemini":
      return process.env.GEMINI_API_KEY;
    case "groq":
      return process.env.GROQ_API_KEY;
    default:
      return undefined;
  }
}
