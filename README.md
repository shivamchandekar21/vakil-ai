<div align="center">

# ⚖️ Vakil AI

### AI-Powered Indian Legal Assistant

[![Next.js](https://img.shields.io/badge/Next.js-14-black?style=for-the-badge&logo=next.js)](https://nextjs.org/)
[![Gemini](https://img.shields.io/badge/Gemini_2.5_Flash-4285F4?style=for-the-badge&logo=google&logoColor=white)](https://ai.google.dev/)
[![Supabase](https://img.shields.io/badge/Supabase-3FCF8E?style=for-the-badge&logo=supabase&logoColor=white)](https://supabase.com/)
[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)

**Ask any question about Indian law and get instant, AI-powered answers backed by real legal sections.**

[Live Demo](https://vakil-ai-three.vercel.app/) · [Report Bug](../../issues) · [Request Feature](../../issues)

</div>

---

## 📋 About

**Vakil AI** is a full-stack AI legal assistant that uses **Retrieval-Augmented Generation (RAG)** to answer questions about Indian law. Instead of relying solely on the AI's training data, it retrieves relevant legal sections from a **vector database** and uses them as context — producing answers that are grounded in actual legislation.

> ⚠️ **Disclaimer**: Vakil AI is an educational project. It is **not** a substitute for professional legal advice.

---

## ✨ Features

| Feature | Description |
|---------|-------------|
| 🔍 **RAG Pipeline** | Retrieves relevant IPC, CrPC, Consumer Protection Act sections from Supabase vector store |
| 🤖 **Gemini 2.5 Flash** | Uses Google's latest LLM for fast, high-quality legal answers |
| 📝 **Citation-backed Answers** | Every response cites the specific Act and Section number |
| ⚡ **Streaming Responses** | Real-time token-by-token streaming via Vercel AI SDK |
| 🛡️ **Graceful Error Handling** | Friendly messages + retry button on API overload (503) |
| 🎨 **Dark/Light Mode** | Fully themed UI with shadcn/ui design tokens |
| 🧠 **Inference Engine** | Built-in forward-chaining rule engine for legal pattern matching |

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────┐
│                     FRONTEND                        │
│   Next.js 14 (App Router) + Tailwind + shadcn/ui    │
│                                                     │
│   Landing Page  ──►  Chat Interface (streaming)     │
└────────────────────────┬────────────────────────────┘
                         │  POST /api/ask
                         ▼
┌─────────────────────────────────────────────────────┐
│                   API ROUTE                         │
│                                                     │
│  1. Generate embedding (gemini-embedding-001)       │
│  2. Vector search  ──►  Supabase pgvector           │
│  3. Build prompt with retrieved context             │
│  4. Stream response (gemini-2.5-flash)              │
└────────────────────────┬────────────────────────────┘
                         │
          ┌──────────────┼──────────────┐
          ▼              ▼              ▼
   ┌────────────┐ ┌────────────┐ ┌────────────┐
   │  Supabase  │ │  Gemini    │ │  Gemini    │
   │  pgvector  │ │  Embedding │ │  2.5 Flash │
   │  (Vector   │ │  API       │ │  (LLM)     │
   │   Store)   │ │            │ │            │
   └────────────┘ └────────────┘ └────────────┘
```

---

## 🛠️ Tech Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Frontend** | Next.js 14 (App Router) | React framework with server-side rendering |
| **Styling** | Tailwind CSS + shadcn/ui | Utility-first CSS with design tokens |
| **AI Model** | Google Gemini 2.5 Flash | Large Language Model for response generation |
| **Embeddings** | Gemini Embedding 001 | Text-to-vector conversion for semantic search |
| **AI SDK** | Vercel AI SDK (`ai`, `@ai-sdk/google`) | Streaming, retries, and unified AI interface |
| **Vector DB** | Supabase (pgvector) | Store and search legal document embeddings |
| **Language** | TypeScript | Type-safe JavaScript |

---

## 📂 Project Structure

```
vakil-ai/
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── ask/route.ts         # Main RAG endpoint (embed → search → stream)
│   │   │   ├── embed/route.ts       # Embedding generation endpoint
│   │   │   └── search/route.ts      # Similarity search endpoint
│   │   ├── chat/page.tsx            # Chat interface page
│   │   ├── history/page.tsx         # Chat history page
│   │   ├── layout.tsx               # Root layout with metadata
│   │   ├── page.tsx                 # Landing page
│   │   └── globals.css              # Design tokens (light/dark)
│   ├── components/
│   │   ├── ChatUI.tsx               # Chat component with streaming + retry
│   │   ├── CitationBadge.tsx        # Legal citation display
│   │   └── LegalCard.tsx            # Legal section card
│   └── lib/
│       ├── embeddings.ts            # Gemini embedding wrapper
│       ├── gemini.ts                # Gemini client config
│       ├── supabase.ts              # Supabase client config
│       ├── rag.ts                   # RAG pipeline
│       └── inference/               # Forward-chaining inference engine
│           ├── inferenceEngine.ts   # Core engine
│           ├── forwardChainer.ts    # Forward chaining logic
│           ├── patternMatcher.ts    # Pattern matching
│           ├── queryParser.ts       # NL query → structured query
│           ├── ruleDefinitions.ts   # Legal rules knowledge base
│           └── types.ts             # Type definitions
├── data/                            # Legal text data (IPC, CrPC, Consumer)
├── scripts/ingest.ts                # Data ingestion script
├── .env.example                     # Environment variable template
├── package.json
├── tailwind.config.ts
└── tsconfig.json
```

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** 18+ and npm
- A **Google AI Studio** API key → [Get one here](https://aistudio.google.com/apikey)
- A **Supabase** project with pgvector enabled → [Create one here](https://supabase.com/dashboard)

### 1. Clone the repository

```bash
git clone https://github.com/your-username/vakil-ai.git
cd vakil-ai
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

```bash
cp .env.example .env.local
```

Edit `.env.local` and fill in your keys:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_KEY=your-service-key
GEMINI_API_KEY=your-gemini-key
GOOGLE_GENERATIVE_AI_API_KEY=your-gemini-key
```

### 4. Set up Supabase

Create the `search_sections` RPC function in your Supabase SQL editor. Your table should have columns: `act_short`, `section_number`, `title`, `full_text`, and an `embedding` vector column.

### 5. Ingest legal data

```bash
npx tsx scripts/ingest.ts
```

### 6. Run the dev server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) — click **"Start Consultation"** to begin.

---

## 🔌 API Reference

### `POST /api/ask`

Main endpoint. Accepts a user question, performs RAG, and streams back an answer.

**Request body:**
```json
{
  "messages": [
    { "content": "What is the punishment for theft under IPC?" }
  ]
}
```

**Response:** Server-Sent Events (text stream)

**Error codes:**
| Code | Meaning |
|------|---------|
| `400` | Empty message |
| `503` | Model overloaded — retry after a few seconds |
| `500` | Internal server error |

---

## 📄 Legal Data Covered

| Act | Short Code | Description |
|-----|-----------|-------------|
| Indian Penal Code, 1860 | IPC | Criminal offenses and penalties |
| Code of Criminal Procedure, 1973 | CrPC | Criminal trial procedures |
| Consumer Protection Act, 2019 | Consumer | Consumer rights and dispute resolution |

---

## 🤝 Contributing

Contributions are welcome! Please open an issue first to discuss what you'd like to change.

1. Fork the repo
2. Create your branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

## 📜 License

This project is open source and available under the [MIT License](LICENSE).

---

<div align="center">

**Built with ❤️ by Shivam Chandekar**

</div>
