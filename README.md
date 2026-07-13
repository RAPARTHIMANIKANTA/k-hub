# Aura AI Chat: Intelligent Conversation Workspace

Aura AI Chat is a sleek, responsive, and premium web-based chatbot workspace built from scratch using **Next.js** (App Router, React, TypeScript) and styled completely using **Vanilla CSS Modules** for maximum visual quality and custom animations.

The application allows holding multi-turn conversations with AIs across multiple model providers:
1. **Google Gemini** (default - utilizing `@google/generative-ai`)
2. **OpenAI** (utilizing official `openai` SDK)
3. **Groq** (using high-speed Llama models via OpenAI compatibility layer)

---

## 🌟 Key Features & Added Value

Beyond a simple chatbot mockup, this application includes:
- **Provider & Model Switching**: Real-time switching between Google Gemini (`gemini-1.5-flash`, `gemini-1.5-pro`), OpenAI (`gpt-4o-mini`, `gpt-4o`), and Groq (`llama-3.1-8b`, `llama-3.1-70b`, `mixtral-8x7b`).
- **Secure Credentials Manager**: Users can either set keys globally on the server (via `.env` file) OR securely in their browser (`localStorage`), which are sent inside request headers only when making completions.
- **Advanced System Prompts**: Instruct the AI how to behave (e.g. "Be concise", "Explain like I'm 5 years old", "Act as a professional code editor") directly in settings.
- **Glassmorphic Responsive UI**: Beautiful sidebar layout with smooth sliding drawers for mobile devices, typing animation states, and glowing accents.
- **Custom Markdown Code block Renderer**: Automatically parses backticks in AI responses to render styled code blocks with dedicated syntax tags and an interactive **Copy to Clipboard** button.
- **Session-based JSON Database**: Fully persists conversations locally in `data/conversations.json` (auto-creating directories if needed). Includes inline title renaming, auto-generated title summaries from the first message, and delete confirmation dialogues.

---

## 🚀 Setup & Installation

### 1. Prerequisites
Ensure you have [Node.js](https://nodejs.org/) installed (v18.0.0 or higher is recommended; verified on v22.19.0).

### 2. Install Dependencies
Clone or download the workspace and run the following command in the project root:
```bash
npm install
```

### 3. Configure API Keys (Optional)
You can configure your API credentials using environment variables. Copy `.env.example` to `.env` in the root folder:
```bash
cp .env.example .env
```
Open `.env` and paste your respective API keys:
```env
GEMINI_API_KEY=your_gemini_api_key
OPENAI_API_KEY=your_openai_api_key
GROQ_API_KEY=your_groq_api_key
```

*Note: If you do not configure keys in `.env`, you can enter them at any time in the web UI by clicking the **Settings** gear icon in the bottom-left.*

### 4. Run the Development Server
Launch the unified server with:
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser to experience Aura AI Chat.

---

## 📂 Project Architecture

```
├── data/
│   └── conversations.json           # Stores chat histories (JSON format)
├── src/
│   ├── app/
│   │   ├── api/                     # Backend API Routes
│   │   │   ├── chat/
│   │   │   │   └── route.ts         # Handles messages & queries selected provider
│   │   │   └── conversations/
│   │   │       ├── route.ts         # List all chats / Create new chat session
│   │   │       └── [id]/
│   │   │           └── route.ts     # GET single chat / Rename / Delete
│   │   ├── globals.css              # Reset rules and core CSS variables theme
│   │   ├── layout.tsx               # App router layout & Aura site metadata
│   │   ├── page.module.css          # Core page container layout
│   │   └── page.tsx                 # Client state orchestrator for AI session
│   ├── components/                  # Premium custom UI components
│   │   ├── ChatArea.tsx             # Scrollable messages view + prompts + inputs
│   │   ├── ChatArea.module.css      # Vanilla CSS rules for glassmorphic cards
│   │   ├── Sidebar.tsx              # Chat lists sidebar drawer
│   │   ├── Sidebar.module.css       # Sliding animation drawers for responsive scaling
│   │   ├── SettingsModal.tsx        # Settings prompt panel for models and keys
│   │   └── SettingsModal.module.css # Styling for settings dashboard overlays
│   ├── lib/                         # Shared utilities
│   │   ├── db.ts                    # Synchronized JSON file-based database client
│   │   └── ai.ts                    # AI provider adapter wrapper (Gemini, OpenAI, Groq)
│   └── types/
│       └── chat.ts                  # Shared TypeScript interfaces
```

---

## 🛠 Verification & Development
The project runs standard Next.js building rules. You can run production builds or code checks:
```bash
# Check TypeScript compiling and build production package
npm run build

# Start production server
npm run start

# Run ESLint validation
npm run lint
```
