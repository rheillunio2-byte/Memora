<p align="center"><img src="assets/headers/memora-readme.gif" alt="Memora animated header" width="100%"></p>

<p align="center"><b>An AI-powered learning platform that turns your notes, slides, and documents into reviewers, flashcards, and practice exams, then keeps you on schedule with spaced repetition.</b></p>

<p align="center">
  <a href="#overview">Overview</a> ·
  <a href="#application-preview">Preview</a> ·
  <a href="#features">Features</a> ·
  <a href="#technology-stack">Tech Stack</a> ·
  <a href="#architecture">Architecture</a> ·
  <a href="#getting-started">Getting Started</a> ·
  <a href="#testing">Testing</a> ·
  <a href="#known-limitations">Limitations</a> ·
  <a href="CONTRIBUTING.md">Contributing</a>
</p>

<p align="center">
  <img alt="CI" src="https://github.com/rheillunio2-byte/Memora/actions/workflows/ci.yml/badge.svg">
  <a href="LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/License-MIT-58D6DF"></a>
  <img alt="Status: prototype" src="https://img.shields.io/badge/Status-Prototype-6D63E8">
</p>

---

## Overview

**MEMORA** helps students study with intention. Bring a PDF, Word document, slide deck, plain notes, or just a topic, and MEMORA builds a study set from it: a structured **reviewer**, key **terms**, **flashcards**, and a **practice exam**.

From there the learning loop continues. Flashcards are scheduled with spaced repetition, exam mistakes are collected in a notebook, and a progress dashboard shows where to focus next.

- **Source-grounded prompts.** The AI is instructed to treat your material as the only factual authority and to flag anything unsupported. This reduces, but does not eliminate, wrong answers; see [Known Limitations](#known-limitations).
- **Validated output.** Generated questions are checked before they are saved (see [AI reliability](#ai-reliability)).
- **Honest data.** Statistics come from your real activity. There are no fake numbers or sample users.
- **Private by default.** Your workspace is stored in your own browser, and the AI key stays on the server.

## Application Preview

<div align="center">

### Overview
<img src="images/Overview.PNG" width="90%" alt="MEMORA dashboard overview"/>

*A learning command center: your next step, study goal, statistics, upcoming reviews, and recommendations.*

<br/>

### My Library
<img src="images/My%20Library.PNG" width="90%" alt="MEMORA study library"/>

*Every study set you create, organized in one place.*

<br/>

### Smart Reviewer
<img src="images/Smart%20Reviewer.PNG" width="90%" alt="MEMORA Smart Reviewer"/>

*A document-intelligence workspace with collapsible sections, key terms, and a study checklist.*

<br/>

### Mistake Notebook
<img src="images/Mistake%20Notebook.PNG" width="90%" alt="MEMORA Mistake Notebook"/>

*Every wrong answer collected with its explanation, ready to turn into a flashcard.*

<br/>

### Progress
<img src="images/Progress.PNG" width="90%" alt="MEMORA progress analytics"/>

*Accuracy trends, topic performance, and examination history.*

<br/>

### Ask MEMORA
<img src="images/Ask%20Memora.PNG" width="90%" alt="MEMORA conversational study companion"/>

*A study companion that answers using the study set you selected.*

</div>

---

## Features

| Area | What it does |
|---|---|
| **Dashboard** | Next-step recommendation, daily goal ring, study time, streak, upcoming reviews, and recent activity, all computed from your own activity. |
| **Study set generation** | Upload **PDF, DOCX, PPTX, or TXT**, or write a topic prompt. Choose question count, difficulty, and custom instructions. Text is extracted in your browser first. |
| **Smart Reviewer** | Generated reviewer with collapsible sections, key terms, and a study checklist. |
| **Flashcard Studio** | 3D flip cards with keyboard control, Again/Hard/Good/Easy rating with the next interval shown, and your own custom cards. |
| **TestForge** | Focused exam mode with a question navigator, flagging, timer, topic breakdown, and full answer review. |
| **MemoryLoop** | Spaced repetition using an SM-2-inspired scheduler. |
| **Mistake Notebook** | Every missed question with its answer and explanation; convert one into a flashcard in a click. |
| **Progress Intelligence** | Accuracy trend, exam time per day, topic performance, and exam history. |
| **Ask MEMORA** | A study companion that answers using the study set you selected and is told to separate source-supported facts from general explanation. |
| **Interface** | Dark theme with a light option, responsive layout with a mobile bottom bar, accessible dialogs, keyboard shortcuts, and reduced-motion support. |

### AI reliability

The server (`MEMORA/server`) does not trust model output blindly:

- Multiple-choice questions must have exactly four distinct choices, and the answer key must match one of them.
- True/false answers are normalised; questions with unknown types or too little text are dropped.
- Questions the model marks as unsupported by the source are removed, and duplicate questions and flashcards are removed.
- Malformed JSON is tolerated when it can be recovered, and retried when it cannot.
- Requests have a 60-second timeout and retry with backoff on rate limits (429), provider errors (5xx), and timeouts. Missing or rejected API keys produce a clear error and are not retried.
- The API key is sent in a request header, never in the URL, and never reaches the browser.

### Document processing

- Accepted: `.pdf`, `.docx`, `.pptx`, `.txt`, up to **20 MB**. Empty and unsupported files are rejected before processing.
- PDF text is labelled by page (`[Page N]`) and PPTX text by slide (`[Slide N]`) so the AI can cite locations.
- Password-protected or corrupted files produce a specific message.
- Pages with little extractable text are flagged as possibly scanned. **MEMORA does not perform OCR**; a file with no readable text is rejected.
- Creating a set from material that matches an existing set (ignoring case and whitespace) is blocked to avoid duplicates.

---

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, TypeScript 5.7, Vite 6, Framer Motion 11, Recharts 2, Lucide React, custom CSS (no UI framework) |
| Backend | Node.js, Express 4, Zod |
| AI | Google Gemini API (default model `gemini-2.0-flash`) |
| Documents | pdfjs-dist (PDF), Mammoth (DOCX), JSZip (PPTX) |
| Storage | Browser `localStorage`. `MEMORA/database/schema.sql` is an optional Supabase/PostgreSQL foundation that is **not connected** to the app. |
| Tooling | tsx, concurrently, Vitest, GitHub Actions |

---

## Architecture

```mermaid
flowchart LR
    A["Upload a file<br/>or write a prompt"] --> B["Browser extracts text<br/>PDF · DOCX · PPTX · TXT"]
    B --> C["Express API<br/>/api/generate · /api/ask"]
    C --> D["Gemini<br/>(timeout + retry)"]
    D --> V["Validation<br/>server/validate.ts"]
    V --> E["Study set<br/>Reviewer · Terms · Flashcards · Questions"]
    E --> F[("Browser localStorage")]
    F --> G["Flashcards · TestForge<br/>MemoryLoop · Progress"]
```

### Spaced repetition

| Recall | Result |
|---|---|
| **Again / Hard** | The card returns tomorrow and its repetition count resets |
| **First good recall** | Reviewed again in **1 day** |
| **Second good recall** | Reviewed again in **6 days** |
| **After that** | The previous interval is multiplied by the card's **ease factor** (clamped between 1.3 and 2.8) |

The scheduler is in [`MEMORA/src/lib/srs.ts`](MEMORA/src/lib/srs.ts). Streak and daily-goal tracking are in [`MEMORA/src/lib/progress.ts`](MEMORA/src/lib/progress.ts). Both are unit tested.

### Project structure

```text
Memora/
├── MEMORA/                    # The application
│   ├── src/
│   │   ├── App.tsx            # State, handlers, page routing
│   │   ├── components/        # UI primitives, shell, modals, charts
│   │   ├── pages/             # Dashboard, Library, Reviewer, Flashcards, TestForge,
│   │   │                      # MemoryLoop, Mistakes, Insights, Ask, Settings
│   │   ├── lib/               # SM-2 scheduler, progress/streak, source checks, storage, motion
│   │   └── services/          # Document extraction and AI requests
│   ├── server/
│   │   ├── index.ts           # Express routes
│   │   ├── gemini.ts          # Gemini client: timeout, retry, error mapping
│   │   └── validate.ts        # Validation and de-duplication of AI output
│   ├── tests/                 # Vitest unit tests
│   ├── database/schema.sql    # Optional Supabase foundation (not wired in)
│   └── .env.example
├── assets/headers/            # Animated README/CONTRIBUTING banners + generator script
├── images/                    # README screenshots
├── .github/                   # CI workflow, issue and PR templates
├── CHANGELOG.md · CONTRIBUTING.md · LICENSE · README.md
```

---

## Getting Started

### Prerequisites

- **Node.js 18+** (20 recommended)
- A **Google Gemini API key** for AI features ([get one](https://aistudio.google.com/app/apikey)). Without it the interface opens, but generation and Ask MEMORA return an error.

### Install and configure

```bash
git clone https://github.com/rheillunio2-byte/Memora.git
cd Memora/MEMORA
npm install
cp .env.example .env     # then set GEMINI_API_KEY in .env
```

### Run locally

```bash
npm run dev
```

| Service | URL |
|---|---|
| Web app | http://localhost:5173 |
| API | http://localhost:8787 |
| Health check | http://localhost:8787/api/health (reports `aiConfigured`) |

### Environment variables

| Variable | Required | Description |
|---|---|---|
| `GEMINI_API_KEY` | For AI features | Gemini API key. **Server-side only. Never prefix it with `VITE_`.** |
| `GEMINI_MODEL` | No | Model name (default `gemini-2.0-flash`) |
| `PORT` | No | API port (default `8787`) |
| `CORS_ORIGIN` | No | Comma-separated allowed origins for the API. Defaults to any origin; set it in production. |

### Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start client and server together |
| `npm run dev:client` / `npm run dev:server` | Start one side only |
| `npm run build` | Type-check and build for production |
| `npm run preview` | Preview the production build |
| `npm start` | Run the API server |
| `npm test` | Run the unit tests |

### Keyboard shortcuts

| Where | Keys |
|---|---|
| Anywhere | `Ctrl/Cmd + K` focuses search |
| Flashcards | `Space` flip · `←` `→` navigate · `1`–`4` rate after flipping |
| TestForge | `A`–`D` or `1`–`4` answer · `←` `→` navigate |
| Dialogs | `Esc` closes · `Tab` stays inside the dialog |

---

## Testing

```bash
cd MEMORA
npm test          # Vitest unit tests
npm run build     # TypeScript type-check + production build
```

The suite covers the SM-2 scheduler, study streak and daily-goal logic, AI output validation (answer keys, duplicates, malformed JSON), the Gemini client (retry, timeout, key handling), and upload checks and PPTX parsing. CI runs both commands on every push and pull request. There are currently no automated browser tests and no tests that call the live Gemini API.

---

## Deployment

MEMORA is two pieces: a static Vite build (`npm run build` produces `MEMORA/dist`) and an Express API (`npm start`). The client calls `/api/*` on the same origin, so host both behind one domain or add a reverse proxy that forwards `/api` to the server. Set `GEMINI_API_KEY` on the server only, and set `CORS_ORIGIN` if the API is served from a different origin. No one-click deployment configuration is included yet.

---

## Privacy and Security

- The Gemini key lives on the server and is never exposed to the browser.
- Study sets, results, and settings are stored in **your browser** (`localStorage`). There are no accounts, so there is no server-side user data to isolate.
- When you generate a set or ask a question, the relevant source text is sent to the Gemini API through the MEMORA server.
- The API has input size limits (8 MB request body, 180,000 characters of source text) but **no authentication or rate limiting**. Do not expose it publicly without adding them.
- Never commit your `.env` file. See [CONTRIBUTING.md](CONTRIBUTING.md#11-security) for reporting vulnerabilities.

---

## Known Limitations

- **No accounts or cloud sync.** Data lives in one browser; clearing site data removes it. Browser storage is limited in size, and a failed save is logged to the console.
- **AI output can be wrong.** Validation catches structural problems (bad answer keys, duplicates), not factual errors. Verify important information against your original materials. Page and section citations depend on the model following its instructions and are not verified.
- **No OCR.** Scanned or image-only PDFs cannot be processed.
- **Large documents** are truncated to the first 160,000 characters for generation.
- **MemoryLoop** opens a collection's full deck rather than only due cards.
- **MEMORA Pro** is a preview; no payments or limits are enforced.
- The **Supabase schema** is a foundation and is not connected to the app.
- **Not yet verified here:** behaviour against a live Gemini key, and automated browser or responsive-layout testing.

---

## Roadmap

These are plans, not current features.

- [ ] Review only the cards that are due.
- [ ] User accounts and cloud sync (Supabase).
- [ ] Study set import and export.
- [ ] Timed exam mode and additional question formats.
- [ ] API authentication and rate limiting.
- [ ] Browser end-to-end tests and expanded accessibility testing.

---

## Contributing

Contributions are welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md) first, then fork, branch, test, and open a pull request.

## License

MEMORA is released under the **MIT License**. See [LICENSE](LICENSE).

## Developer

Built by [Rheil Evans Lunio (RETL)](https://github.com/rheillunio2-byte), a Computer Science student at USTP Cagayan de Oro.

<p align="center"><b>UNDERSTAND · PRACTICE · REMEMBER · MASTER</b></p>
