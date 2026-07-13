"use client";

import React, { useState, useEffect, useRef } from "react";
import Sidebar from "@/components/Sidebar";
import ChatArea from "@/components/ChatArea";
import SettingsModal from "@/components/SettingsModal";
import { Conversation, Message, ProviderKeys } from "@/types/chat";
import styles from "./page.module.css";

export default function Home() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isTyping, setIsTyping] = useState(false);
  const typingTimerRef = useRef<NodeJS.Timeout | null>(null);

  const [currentConfig, setCurrentConfig] = useState({
    provider: "gemini" as "gemini" | "groq",
    model: "gemini-3.5-flash",
    systemPrompt: "You are a helpful, friendly AI assistant.",
    theme: "dark" as "dark" | "light" | "purple",
  });

  // Apply theme to document documentElement
  useEffect(() => {
    if (typeof window !== "undefined") {
      document.documentElement.setAttribute("data-theme", currentConfig.theme);
    }
  }, [currentConfig.theme]);

  // 1. Load configuration from localStorage on mount
  useEffect(() => {
    if (typeof window !== "undefined") {
      const storedConfig = localStorage.getItem("aura_config");
      if (storedConfig) {
        try {
          setCurrentConfig(JSON.parse(storedConfig));
        } catch (e) {
          console.error("Error parsing stored config:", e);
        }
      }
    }
    fetchConversations();
  }, []);

  // 2. Fetch conversations list
  const fetchConversations = async () => {
    try {
      const res = await fetch("/api/conversations");
      if (!res.ok) throw new Error("Failed to load conversations");
      const data = await res.json();
      setConversations(data);
      if (data.length > 0 && !activeId) {
        // Automatically load the latest conversation details
        handleSelectConversation(data[0].id);
      }
    } catch (err: any) {
      console.error(err);
      setError("Could not load conversations from server.");
    }
  };

  // 3. Select a conversation and load full message history
  const handleSelectConversation = async (id: string) => {
    try {
      const res = await fetch(`/api/conversations/${id}`);
      if (!res.ok) throw new Error("Failed to load conversation history");
      const fullChat = await res.json();

      setConversations((prev) =>
        prev.map((c) => (c.id === id ? fullChat : c))
      );
      setActiveId(id);
      setError(null);
    } catch (err: any) {
      console.error(err);
      setError("Failed to load conversation messages.");
    }
  };

  // 4. Create new conversation session
  const handleNewConversation = async () => {
    try {
      const res = await fetch("/api/conversations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          provider: currentConfig.provider,
          model: currentConfig.model,
          systemPrompt: currentConfig.systemPrompt,
        }),
      });

      if (!res.ok) throw new Error("Failed to create conversation");
      const newChat = await res.json();

      setConversations((prev) => [newChat, ...prev]);
      setActiveId(newChat.id);
      setError(null);
      return newChat.id;
    } catch (err: any) {
      console.error(err);
      setError("Failed to create new conversation.");
      return null;
    }
  };

  // 5. Delete conversation
  const handleDeleteConversation = async (id: string) => {
    try {
      const res = await fetch(`/api/conversations/${id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Failed to delete conversation");

      setConversations((prev) => prev.filter((c) => c.id !== id));
      if (activeId === id) {
        const remaining = conversations.filter((c) => c.id !== id);
        if (remaining.length > 0) {
          handleSelectConversation(remaining[0].id);
        } else {
          setActiveId(null);
        }
      }
    } catch (err: any) {
      console.error(err);
      setError("Failed to delete conversation.");
    }
  };

  // 6. Rename conversation
  const handleRenameConversation = async (id: string, newTitle: string) => {
    try {
      const res = await fetch(`/api/conversations/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: newTitle }),
      });
      if (!res.ok) throw new Error("Failed to rename conversation");
      const updated = await res.json();

      setConversations((prev) =>
        prev.map((c) => (c.id === id ? { ...c, title: updated.title } : c))
      );
    } catch (err: any) {
      console.error(err);
      setError("Failed to rename conversation.");
    }
  };

  // 7. Send message & orchestrate AI response
  const handleSendMessage = async (content: string) => {
    setIsLoading(true);
    setError(null);

    let chatId = activeId;

    // A. If no active conversation, create one first
    if (!chatId) {
      const newId = await handleNewConversation();
      if (!newId) {
        setIsLoading(false);
        return;
      }
      chatId = newId;
    }

    // B. Optimistically append user message to local state
    const tempUserMsg: Message = {
      id: "temp-user-id-" + Date.now(),
      role: "user",
      content,
      timestamp: Date.now(),
    };

    setConversations((prev) =>
      prev.map((c) => {
        if (c.id === chatId) {
          let updatedTitle = c.title;
          if (c.title === "ANYTHING AI" || c.title === "New Chat" || c.title === "") {
            const firstUserMsg = c.messages.find((m) => m.role === "user") || tempUserMsg;
            updatedTitle = firstUserMsg.content.trim().substring(0, 30) + (firstUserMsg.content.length > 30 ? "..." : "");
          }

          return {
            ...c,
            title: updatedTitle || "ANYTHING AI",
            messages: [...c.messages, tempUserMsg],
          };
        }
        return c;
      })
    );

    // Get API key from localStorage based on current provider
    const keys: ProviderKeys = {
      gemini: localStorage.getItem("aura_key_gemini") || undefined,
      groq: localStorage.getItem("aura_key_groq") || undefined,
    };
    const activeKey = keys[currentConfig.provider];

    try {
      // C. Submit user message to API route
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          conversationId: chatId,
          content,
          provider: currentConfig.provider,
          model: currentConfig.model,
          systemPrompt: currentConfig.systemPrompt,
          apiKey: activeKey,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        // If API returned a custom error with userMessage saved in DB
        if (data.userMessage) {
          // Replace temp user message with actual saved user message
          setConversations((prev) =>
            prev.map((c) => {
              if (c.id === chatId) {
                const filtered = c.messages.filter((m) => m.id !== tempUserMsg.id);
                return {
                  ...c,
                  messages: [...filtered, data.userMessage],
                };
              }
              return c;
            })
          );
        }
        throw new Error(data.error || "Failed to process chat completion.");
      }

      // D. Add optimistically saved messages with typing placeholder for assistant
      setConversations((prev) =>
        prev.map((c) => {
          if (c.id === chatId) {
            const otherMessages = c.messages.filter((m) => m.id !== tempUserMsg.id);
            return {
              ...c,
              title: data.conversation.title,
              messages: [
                ...otherMessages,
                data.userMessage,
                { ...data.assistantMessage, content: "" }, // Start assistant content as empty
              ],
              updatedAt: data.conversation.updatedAt,
            };
          }
          return c;
        })
      );

      // E. Trigger typewriter animation to type out the content smoothly
      const fullText = data.assistantMessage.content;
      const assistantId = data.assistantMessage.id;
      let currentIndex = 0;

      // Aim for ~120 steps to keep the animation fast but smooth
      const chunkSize = Math.max(1, Math.ceil(fullText.length / 120));
      const intervalMs = 15; // 60fps refresh rate

      setIsTyping(true);
      typingTimerRef.current = setInterval(() => {
        currentIndex += chunkSize;
        
        if (currentIndex >= fullText.length) {
          if (typingTimerRef.current) {
            clearInterval(typingTimerRef.current);
            typingTimerRef.current = null;
          }
          setIsTyping(false);
          // Set to the exact full text to guarantee correct formatting/whitespace
          setConversations((prev) =>
            prev.map((c) => {
              if (c.id === chatId) {
                return {
                  ...c,
                  messages: c.messages.map((m) =>
                    m.id === assistantId ? { ...m, content: fullText } : m
                  ),
                };
              }
              return c;
            })
          );
          return;
        }

        const slicedText = fullText.slice(0, currentIndex);
        setConversations((prev) =>
          prev.map((c) => {
            if (c.id === chatId) {
              return {
                ...c,
                messages: c.messages.map((m) =>
                  m.id === assistantId ? { ...m, content: slicedText } : m
                ),
              };
            }
            return c;
          })
        );
      }, intervalMs);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Failed to send message.");
      // Rollback the optimistic user message if the message was not saved
      setConversations((prev) =>
        prev.map((c) => {
          if (c.id === chatId && c.messages.length > 0) {
            // If the message list only contains our optimistic message, empty it
            const hasSavedMsg = c.messages.some((m) => m.id !== tempUserMsg.id);
            if (!hasSavedMsg) {
              return { ...c, messages: [] };
            }
            return {
              ...c,
              messages: c.messages.filter((m) => m.id !== tempUserMsg.id),
            };
          }
          return c;
        })
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveSettings = (config: any) => {
    const newConfig = {
      provider: config.provider,
      model: config.model,
      systemPrompt: config.systemPrompt,
      theme: config.theme,
    };
    setCurrentConfig(newConfig);
    localStorage.setItem("aura_config", JSON.stringify(newConfig));
  };

  const handleStopTyping = () => {
    if (typingTimerRef.current) {
      clearInterval(typingTimerRef.current);
      typingTimerRef.current = null;
    }
    setIsTyping(false);
    setIsLoading(false);
  };

  const activeChat = conversations.find((c) => c.id === activeId) || null;

  return (
    <div className={styles.container}>
      <Sidebar
        conversations={conversations}
        activeId={activeId}
        onSelectConversation={handleSelectConversation}
        onDeleteConversation={handleDeleteConversation}
        onRenameConversation={handleRenameConversation}
        onNewConversation={handleNewConversation}
        onOpenSettings={() => setSettingsOpen(true)}
        mobileOpen={mobileSidebarOpen}
        onToggleMobile={() => setMobileSidebarOpen(!mobileSidebarOpen)}
      />

      <ChatArea
        conversation={activeChat}
        onSendMessage={handleSendMessage}
        isLoading={isLoading}
        isTyping={isTyping}
        onStopTyping={handleStopTyping}
        onToggleSidebar={() => setMobileSidebarOpen(true)}
        error={error}
        onClearError={() => setError(null)}
      />

      <SettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onSave={handleSaveSettings}
        currentConfig={currentConfig}
      />
    </div>
  );
}
