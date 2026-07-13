"use client";

import React, { useState, useEffect } from "react";
import styles from "./SettingsModal.module.css";
import { ProviderKeys } from "@/types/chat";

interface SettingsConfig {
  provider: "gemini" | "groq";
  model: string;
  systemPrompt: string;
  theme: "dark" | "light" | "purple";
  keys: ProviderKeys;
}

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (config: SettingsConfig) => void;
  currentConfig: {
    provider: "gemini" | "groq";
    model: string;
    systemPrompt: string;
    theme: "dark" | "light" | "purple";
  };
}

const PROVIDER_MODELS = {
  gemini: [
    { value: "gemini-1.5-flash", label: "Gemini 1.5 Flash (Stable - Recommended)" },
    { value: "gemini-1.5-pro", label: "Gemini 1.5 Pro (Deep Analysis)" },
    { value: "gemini-2.0-flash-exp", label: "Gemini 2.0 Flash (Experimental)" },
    { value: "gemini-3.5-flash", label: "Gemini 3.5 Flash (Requested)" },
    { value: "gemini-3.5-pro", label: "Gemini 3.5 Pro (Requested)" },
  ],
  groq: [
    { value: "llama-3.1-8b-instant", label: "Llama 3.1 8B (Ultra-fast)" },
    { value: "llama-3.1-70b-versatile", label: "Llama 3.1 70B (Powerful)" },
    { value: "mixtral-8x7b-32768", label: "Mixtral 8x7B (High Quality)" },
  ],
};

export default function SettingsModal({
  isOpen,
  onClose,
  onSave,
  currentConfig,
}: SettingsModalProps) {
  const [provider, setProvider] = useState<"gemini" | "groq">(
    currentConfig.provider
  );
  const [model, setModel] = useState<string>(currentConfig.model);
  const [systemPrompt, setSystemPrompt] = useState<string>(
    currentConfig.systemPrompt
  );
  const [theme, setTheme] = useState<"dark" | "light" | "purple">(
    currentConfig.theme
  );
  const [keys, setKeys] = useState<ProviderKeys>({
    gemini: "",
    groq: "",
  });

  // Load API keys from localStorage on mount
  useEffect(() => {
    if (typeof window !== "undefined") {
      const storedGemini = localStorage.getItem("aura_key_gemini") || "";
      const storedGroq = localStorage.getItem("aura_key_groq") || "";
      setKeys({
        gemini: storedGemini,
        groq: storedGroq,
      });
    }
  }, [isOpen]);

  // Sync model with selected provider when provider changes
  useEffect(() => {
    // If current selected model is not in new provider's list, select default model
    const availableModels = PROVIDER_MODELS[provider];
    const isModelAvailable = availableModels.some((m) => m.value === model);
    if (!isModelAvailable) {
      setModel(availableModels[0].value);
    }
  }, [provider, model]);

  if (!isOpen) return null;

  const handleKeyChange = (prov: keyof ProviderKeys, value: string) => {
    setKeys((prev) => ({ ...prev, [prov]: value }));
  };

  const handleSave = () => {
    // Save keys to localStorage
    localStorage.setItem("aura_key_gemini", keys.gemini || "");
    localStorage.setItem("aura_key_groq", keys.groq || "");

    onSave({
      provider,
      model,
      systemPrompt,
      theme,
      keys,
    });
    onClose();
  };

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.header}>
          <div className={styles.title}>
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
              <circle cx="12" cy="12" r="3"></circle>
              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
            </svg>
            Settings
          </div>
          <button className={styles.closeButton} onClick={onClose} aria-label="Close settings">
            <svg
              width="18"
              height="18"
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

        <div className={styles.content}>
          {/* AI Settings Section */}
          <div className={styles.section}>
            <div className={styles.sectionTitle}>AI Configuration</div>

            <div className={styles.formGroup}>
              <label className={styles.label} htmlFor="provider-select">AI Provider</label>
              <select
                id="provider-select"
                className={styles.select}
                value={provider}
                onChange={(e) => setProvider(e.target.value as any)}
              >
                <option value="gemini">Google Gemini</option>
                <option value="groq">Groq</option>
              </select>
            </div>

            <div className={styles.formGroup}>
              <label className={styles.label} htmlFor="model-select">Model</label>
              <select
                id="model-select"
                className={styles.select}
                value={model}
                onChange={(e) => setModel(e.target.value)}
              >
                {PROVIDER_MODELS[provider].map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>

            <div className={styles.formGroup}>
              <label className={styles.label} htmlFor="theme-select">Visual Theme</label>
              <select
                id="theme-select"
                className={styles.select}
                value={theme}
                onChange={(e) => setTheme(e.target.value as any)}
              >
                <option value="dark">Dark Theme (Default)</option>
                <option value="light">Light Glassmorphic</option>
                <option value="purple">Amethyst Purple</option>
              </select>
            </div>

            <div className={styles.formGroup}>
              <label className={styles.label} htmlFor="system-prompt-input">System Instructions</label>
              <textarea
                id="system-prompt-input"
                className={styles.textarea}
                value={systemPrompt}
                onChange={(e) => setSystemPrompt(e.target.value)}
                placeholder="Instruct the AI how to behave (e.g. 'Act as a professional software engineer...')"
              />
            </div>
          </div>

          {/* Keys Section */}
          <div className={styles.section}>
            <div className={styles.sectionTitle}>API Credentials (Saved Locally)</div>
            <p className={styles.helpText}>
              Enter keys here to save them securely in your browser's local storage. They are only sent to the server for executing your completions. Alternatively, define them in the server's `.env` file.
            </p>

            <div className={styles.formGroup}>
              <label className={styles.label} htmlFor="gemini-key-input">Gemini API Key</label>
              <input
                id="gemini-key-input"
                type="password"
                className={styles.input}
                value={keys.gemini || ""}
                onChange={(e) => handleKeyChange("gemini", e.target.value)}
                placeholder={process.env.NEXT_PUBLIC_HAS_GEMINI_KEY === "true" ? "Using Server Key (Optional override)" : "Enter Gemini API Key"}
              />
            </div>


            <div className={styles.formGroup}>
              <label className={styles.label} htmlFor="groq-key-input">Groq API Key</label>
              <input
                id="groq-key-input"
                type="password"
                className={styles.input}
                value={keys.groq || ""}
                onChange={(e) => handleKeyChange("groq", e.target.value)}
                placeholder={process.env.NEXT_PUBLIC_HAS_GROQ_KEY === "true" ? "Using Server Key (Optional override)" : "Enter Groq API Key"}
              />
            </div>
          </div>
        </div>

        <div className={styles.footer}>
          <button className={`${styles.button} ${styles.cancelButton}`} onClick={onClose}>
            Cancel
          </button>
          <button className={`${styles.button} ${styles.saveButton}`} onClick={handleSave}>
            Save Changes
          </button>
        </div>
      </div>
    </div>
  );
}
