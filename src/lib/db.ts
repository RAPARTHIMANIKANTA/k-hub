import fs from "fs";
import path from "path";
import { Conversation, Message } from "@/types/chat";

const DB_DIR = path.join(process.cwd(), "data");
const DB_FILE = path.join(DB_DIR, "conversations.json");

// Ensure DB directory and file exist
function initDb() {
  if (!fs.existsSync(DB_DIR)) {
    fs.mkdirSync(DB_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify([], null, 2), "utf-8");
  }
}

export function getConversations(): Conversation[] {
  initDb();
  try {
    const data = fs.readFileSync(DB_FILE, "utf-8");
    const list = JSON.parse(data) as Conversation[];
    
    // Auto-migrate placeholder titles if conversation has user messages
    let migrated = false;
    const updatedList = list.map((c) => {
      if (c.title === "ANYTHING AI" || c.title === "New Chat" || c.title === "") {
        const firstUserMsg = c.messages.find((m) => m.role === "user");
        if (firstUserMsg) {
          migrated = true;
          const title = firstUserMsg.content.trim().substring(0, 30) + (firstUserMsg.content.length > 30 ? "..." : "");
          return { ...c, title: title || "ANYTHING AI" };
        }
      }
      return c;
    });

    if (migrated) {
      fs.writeFileSync(DB_FILE, JSON.stringify(updatedList, null, 2), "utf-8");
      return updatedList;
    }

    return list;
  } catch (error) {
    console.error("Error reading database:", error);
    return [];
  }
}

export function saveConversations(conversations: Conversation[]) {
  initDb();
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(conversations, null, 2), "utf-8");
  } catch (error) {
    console.error("Error writing database:", error);
  }
}

export function getConversationById(id: string): Conversation | undefined {
  const conversations = getConversations();
  return conversations.find((c) => c.id === id);
}

export function createConversation(
  provider: "gemini" | "groq",
  model: string,
  systemPrompt?: string
): Conversation {
  const conversations = getConversations();
  const newChat: Conversation = {
    id: Math.random().toString(36).substring(2, 15) + Date.now().toString(36),
    title: "ANYTHING AI",
    model,
    provider,
    systemPrompt,
    messages: [],
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
  conversations.unshift(newChat);
  saveConversations(conversations);
  return newChat;
}

export function addMessageToConversation(
  id: string,
  role: "user" | "assistant" | "system",
  content: string
): Message {
  const conversations = getConversations();
  const index = conversations.findIndex((c) => c.id === id);
  if (index === -1) {
    throw new Error("Conversation not found");
  }

  const newMessage: Message = {
    id: Math.random().toString(36).substring(2, 15) + Date.now().toString(36),
    role,
    content,
    timestamp: Date.now(),
  };

  conversations[index].messages.push(newMessage);
  conversations[index].updatedAt = Date.now();

  // Auto-generate title from first user message if title is still default placeholder
  if (
    conversations[index].title === "ANYTHING AI" ||
    conversations[index].title === "New Chat" ||
    conversations[index].title === ""
  ) {
    const firstUserMsg = conversations[index].messages.find((m) => m.role === "user");
    if (firstUserMsg) {
      const title = firstUserMsg.content.trim().substring(0, 30) + (firstUserMsg.content.length > 30 ? "..." : "");
      conversations[index].title = title || "ANYTHING AI";
    }
  }

  saveConversations(conversations);
  return newMessage;
}

export function renameConversation(id: string, title: string): Conversation {
  const conversations = getConversations();
  const index = conversations.findIndex((c) => c.id === id);
  if (index === -1) {
    throw new Error("Conversation not found");
  }

  conversations[index].title = title.trim() || "Untitled Chat";
  conversations[index].updatedAt = Date.now();
  saveConversations(conversations);
  return conversations[index];
}

export function deleteConversation(id: string) {
  const conversations = getConversations();
  const filtered = conversations.filter((c) => c.id !== id);
  saveConversations(filtered);
}

export function updateConversationSettings(
  id: string,
  provider: "gemini" | "groq",
  model: string,
  systemPrompt?: string
): Conversation {
  const conversations = getConversations();
  const index = conversations.findIndex((c) => c.id === id);
  if (index === -1) {
    throw new Error("Conversation not found");
  }

  conversations[index].provider = provider;
  conversations[index].model = model;
  if (systemPrompt !== undefined) {
    conversations[index].systemPrompt = systemPrompt;
  }
  conversations[index].updatedAt = Date.now();
  saveConversations(conversations);
  return conversations[index];
}
