"use client";

import React, { useState, useRef, useEffect } from "react";
import { marked } from "marked";
import styles from "./ChatArea.module.css";
import { Conversation, Message } from "@/types/chat";

interface ChatAreaProps {
  conversation: Conversation | null;
  onSendMessage: (content: string) => void;
  isLoading: boolean;
  isTyping: boolean;
  onStopTyping: () => void;
  onToggleSidebar: () => void;
  error: string | null;
  onClearError: () => void;
}

// Custom parser to safely render markdown paragraphs, headers, and lists
const MarkdownText = ({ text }: { text: string }) => {
  const html = marked.parse(text, { async: false }) as string;
  return (
    <div
      className={styles.markdown}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
};

const CodeBlock = ({ language, code }: { language: string; code: string }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("Failed to copy text: ", err);
    }
  };

  return (
    <div className={styles.codeBlock}>
      <div className={styles.codeHeader}>
        <span className={styles.codeLang}>{language || "code"}</span>
        <button className={styles.copyBtn} onClick={handleCopy}>
          {copied ? (
            <>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" style={{ marginRight: '4px' }}>
                <polyline points="20 6 9 17 4 12"></polyline>
              </svg>
              Copied!
            </>
          ) : (
            <>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" style={{ marginRight: '4px' }}>
                <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
              </svg>
              Copy
            </>
          )}
        </button>
      </div>
      <pre className={styles.codePre}>
        <code className={styles.codeText}>{code}</code>
      </pre>
    </div>
  );
};

const MessageContent = ({ content }: { content: string }) => {
  // Split by triple backticks to isolate code blocks
  const parts = content.split("```");
  return (
    <>
      {parts.map((part, index) => {
        if (index % 2 === 1) {
          // Inside a code block
          const lines = part.split("\n");
          const language = lines[0].trim();
          const code = lines.slice(1).join("\n").trim();
          return <CodeBlock key={index} language={language} code={code} />;
        } else {
          // Standard text with markdown formatting (headers, lists, bold)
          return <MarkdownText key={index} text={part} />;
        }
      })}
    </>
  );
};

export default function ChatArea({
  conversation,
  onSendMessage,
  isLoading,
  isTyping,
  onStopTyping,
  onToggleSidebar,
  error,
  onClearError,
}: ChatAreaProps) {
  const [input, setInput] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [likedIds, setLikedIds] = useState<string[]>([]);
  const [dislikedIds, setDislikedIds] = useState<string[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleCopyMessage = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleLikeMessage = (id: string) => {
    setDislikedIds((prev) => prev.filter((dId) => dId !== id));
    setLikedIds((prev) =>
      prev.includes(id) ? prev.filter((lId) => lId !== id) : [...prev, id]
    );
  };

  const handleDislikeMessage = (id: string) => {
    setLikedIds((prev) => prev.filter((lId) => lId !== id));
    setDislikedIds((prev) =>
      prev.includes(id) ? prev.filter((dId) => dId !== id) : [...prev, id]
    );
  };

  // Auto-scroll to bottom of conversation
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [conversation?.messages, isLoading]);

  // Handle textarea height auto-scaling
  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value);
    if (textareaRef.current) {
      textareaRef.current.style.height = "24px";
      textareaRef.current.style.height = `${textareaRef.current.scrollHeight - 8}px`;
    }
  };

  const handleSend = () => {
    if (!input.trim() || isLoading) return;
    onSendMessage(input.trim());
    setInput("");
    if (textareaRef.current) {
      textareaRef.current.style.height = "24px";
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleSuggestionClick = (promptText: string) => {
    if (isLoading) return;
    onSendMessage(promptText);
  };

  // Welcome page prompts
  const suggestions = [
    {
      title: "Explain recursion",
      desc: "Write a simple analogy explaining code recursion.",
      prompt: "Can you explain recursion to me using a simple analogy? Write some simple Python code to show it.",
    },
    {
      title: "Design a CSS style",
      desc: "Get code for a beautiful gradient button.",
      prompt: "Can you write CSS rules for a sleek modern gradient button with smooth hover scales and reflection glow effects?",
    },
    {
      title: "Find a JS logic bug",
      desc: "Input a loop bug scenario to fix.",
      prompt: "Why does my JS for-loop print duplicates when adding events asynchronously, and how do I fix it?",
    },
    {
      title: "Draft an announcement",
      desc: "Generate professional release notes.",
      prompt: "Write a short, engaging release note announcement for version 1.0 of our AI Chat app.",
    },
  ];

  return (
    <div className={styles.chatArea}>
      {/* Header Panel */}
      <div className={styles.header}>
        <button className={styles.mobileMenuBtn} onClick={onToggleSidebar} aria-label="Open sidebar">
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <line x1="3" y1="12" x2="21" y2="12"></line>
            <line x1="3" y1="6" x2="21" y2="6"></line>
            <line x1="3" y1="18" x2="21" y2="18"></line>
          </svg>
        </button>
        <div className={styles.headerInfo}>
          <div className={styles.headerTitle}>
            ANYTHING AI <span className={styles.statusDot} aria-hidden="true" />
          </div>
        </div>
      </div>

      {/* Messages Scroll View */}
      <div className={styles.messagesContainer}>
        {!conversation || conversation.messages.length === 0 ? (
          <div className={styles.emptyState}>
            <div className={styles.welcomeIcon}>
              <svg
                width="30"
                height="30"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
              </svg>
            </div>
            <h2 className={styles.welcomeTitle}>Welcome to ANYTHING AI</h2>
            <p className={styles.welcomeSubtitle}>
              Select a conversation from the sidebar or click a prompt below to start an interactive chat session.
            </p>

            <div className={styles.suggestionsGrid}>
              {suggestions.map((card, idx) => (
                <button
                  key={idx}
                  className={styles.suggestionCard}
                  onClick={() => handleSuggestionClick(card.prompt)}
                  disabled={isLoading}
                >
                  <span className={styles.suggestionTitle}>{card.title}</span>
                  <span className={styles.suggestionDesc}>{card.desc}</span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          conversation.messages.map((message) => {
            const isUser = message.role === "user";
            return (
              <div
                key={message.id}
                className={`${styles.messageRow} ${isUser ? styles.user : styles.assistant}`}
              >
                <div className={styles.avatar}>
                  {isUser ? "U" : "AI"}
                </div>
                <div className={styles.messageBubble}>
                  <div className={styles.messageContent}>
                    <MessageContent content={message.content} />
                  </div>

                  {!isUser && (
                    <div className={styles.actionRow}>
                      <button
                        className={`${styles.actionBtn} ${copiedId === message.id ? styles.copied : ""}`}
                        onClick={() => handleCopyMessage(message.content, message.id)}
                        aria-label="Copy response"
                        title="Copy response to clipboard"
                      >
                        {copiedId === message.id ? (
                          <>
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                              <polyline points="20 6 9 17 4 12"></polyline>
                            </svg>
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                              <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                              <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                            </svg>
                            <span>Copy</span>
                          </>
                        )}
                      </button>

                      <button
                        className={`${styles.actionBtn} ${likedIds.includes(message.id) ? styles.activeLike : ""}`}
                        onClick={() => handleLikeMessage(message.id)}
                        aria-label="Like response"
                        title="Like this response"
                      >
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                          <path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3zM7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3"></path>
                        </svg>
                      </button>

                      <button
                        className={`${styles.actionBtn} ${dislikedIds.includes(message.id) ? styles.activeDislike : ""}`}
                        onClick={() => handleDislikeMessage(message.id)}
                        aria-label="Dislike response"
                        title="Dislike this response"
                      >
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                          <path d="M10 15v4a3 3 0 0 0 3 3l4-9V2H5.72a2 2 0 0 0-2 1.7l-1.38 9a2 2 0 0 0 2 2.3zm7-13h3a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-3"></path>
                        </svg>
                      </button>
                    </div>
                  )}

                  <div className={styles.messageTime}>
                    {new Date(message.timestamp).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </div>
                </div>
              </div>
            );
          })
        )}

        {/* Streaming Loader / Typing State */}
        {isLoading && (
          <div className={`${styles.messageRow} ${styles.assistant}`}>
            <div className={styles.avatar}>AI</div>
            <div className={styles.messageBubble}>
              <div className={styles.messageContent} style={{ padding: "8px 16px" }}>
                <div className={styles.typingIndicator}>
                  <span className={styles.typingDot} />
                  <span className={styles.typingDot} />
                  <span className={styles.typingDot} />
                </div>
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input controls form */}
      <footer className={styles.footerForm}>
        <div className={styles.formWrapper}>
          {/* Error Prompt */}
          {error && (
            <div className={styles.errorMessage}>
              <span>{error}</span>
              <button className={styles.errorCloseBtn} onClick={onClearError} aria-label="Dismiss error">
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
              </button>
            </div>
          )}

          <div className={styles.inputContainer}>
            <textarea
              ref={textareaRef}
              className={styles.textarea}
              placeholder={
                conversation
                  ? "Type your message..."
                  : "Type to automatically start a new chat..."
              }
              value={input}
              onChange={handleInputChange}
              onKeyDown={handleKeyDown}
              rows={1}
            />
            {(isLoading || isTyping) ? (
              <button
                className={styles.stopBtn}
                onClick={onStopTyping}
                aria-label="Stop generation"
              >
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                </svg>
              </button>
            ) : (
              <button
                className={styles.sendBtn}
                onClick={handleSend}
                disabled={!input.trim()}
                aria-label="Send message"
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <line x1="22" y1="2" x2="11" y2="13"></line>
                  <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
                </svg>
              </button>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}
