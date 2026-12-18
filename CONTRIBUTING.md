<p align="center"><img src="assets/headers/memora-contributing.gif" alt="Memora contributing animated header" width="100%"></p>

<p align="center">Thank you for helping improve <b>MEMORA</b>, an AI-powered learning platform that turns study materials into reviewers, flashcards, and practice exams. Bug fixes, accessibility work, tests, documentation, and interface polish are all welcome.</p>

## Table of contents

1. [Introduction and expectations](#1-introduction-and-expectations)
2. [Prerequisites](#2-prerequisites)
3. [Local development setup](#3-local-development-setup)
4. [Repository structure](#4-repository-structure)
5. [Branch naming](#5-branch-naming)
6. [Commit messages](#6-commit-messages)
7. [Coding standards](#7-coding-standards)
8. [Testing requirements](#8-testing-requirements)
9. [Pull request workflow](#9-pull-request-workflow)
10. [Bug reports and feature suggestions](#10-bug-reports-and-feature-suggestions)
11. [Security](#11-security)
12. [Code of conduct](#12-code-of-conduct)

---

## 1. Introduction and expectations

MEMORA is a prototype maintained by a student developer, so please keep contributions focused and easy to review. These principles apply to every change:

- **Be honest.** No fake data, invented statistics, or decorative numbers. Every figure shown to a learner must come from their real activity.
- **Don't overclaim.** Only document or advertise features you have tested. Keep completed work and planned work clearly separate.
- **Protect secrets and privacy.** Never commit API keys, `.env` files, or real study documents.
- **Preserve what works.** Avoid large rewrites and unnecessary new dependencies. If a change needs a new dependency, explain why in the pull request.
- **Keep it accessible.** Interactive elements must work with a keyboard, and animations must respect reduced-motion settings.

For anything larger than a small fix, please open an issue first so we can agree on the approach.

## 2. Prerequisites

- Node.js 18 or newer (20 recommended) and npm
- Git
- A Google Gemini API key, only if you need to test AI generation ([get one](https://aistudio.google.com/app/apikey)). Everything else, including the full test suite, runs without a key.
- Python 3 with Pillow and numpy, only if you want to regenerate the animated headers.

## 3. Local development setup

```bash
git clone https://github.com/<your-username>/Memora.git
cd Memora/MEMORA
npm install
cp .env.example .env     # add GEMINI_API_KEY if you want to test AI features
npm run dev              # web app on :5173, API on :8787
```

Check that the API is up at http://localhost:8787/api/health. See the [README](README.md#getting-started) for all environment variables and scripts.

## 4. Repository structure

```text
Memora/
├── MEMORA/
│   ├── src/
│   │   ├── App.tsx         # State, handlers, page routing
│   │   ├── components/     # UI primitives, shell, modals, charts
│   │   ├── pages/          # One file per screen
│   │   ├── lib/            # SM-2 scheduler, progress/streak, source checks, storage, motion
│   │   └── services/       # Document extraction and AI requests (browser side)
│   ├── server/             # Express API: index.ts, gemini.ts (client), validate.ts (AI output checks)
│   ├── tests/              # Vitest unit tests
│   └── database/           # Optional Supabase schema (not wired in)
├── assets/headers/         # Animated banners and generate_headers.py
├── images/                 # README screenshots
└── .github/                # CI, issue and PR templates
```

Put logic that can be tested without a browser in `src/lib` or `server/` so it can be unit tested.

## 5. Branch naming

Branch from `main` using a short, lowercase, hyphenated name with a type prefix:

| Prefix | Use for | Example |
|---|---|---|
| `feat/` | New functionality | `feat/due-only-review` |
| `fix/` | Bug fixes | `fix/pdf-password-error` |
| `docs/` | Documentation | `docs/deployment-notes` |
| `test/` | Tests only | `test/quiz-validation` |
| `refactor/` | Behavior-preserving cleanup | `refactor/extract-progress` |
| `chore/` | Tooling, CI, dependencies | `chore/update-vite` |

## 6. Commit messages

Use the [Conventional Commits](https://www.conventionalcommits.org/) style:

```text
<type>(<optional scope>): <short imperative summary>

<optional body explaining what and why>
```

Types: `feat`, `fix`, `docs`, `test`, `refactor`, `style`, `chore`. Examples: `fix(extract): reject password-protected PDFs with a clear message`, `test(validate): cover duplicate question removal`. Keep each commit to one logical change.

## 7. Coding standards

- **TypeScript:** the project builds with `strict` mode. Avoid `any` in new code; validate data from the AI or from storage before using it.
- **React:** function components and hooks; keep page components in `src/pages` and shared pieces in `src/components`.
- **Styling:** use the existing CSS variables in `src/styles.css`; no UI framework is used. Keep dark and light themes working.
- **Motion:** use the shared variants in `src/lib/motion.ts` and respect reduced motion.
- **Accessibility:** semantic elements, labels for inputs, visible focus states, and keyboard support for dialogs and controls.
- **Server:** validate every request body with Zod, return clear JSON errors, and never log or return secrets. AI output must pass through `server/validate.ts` before it reaches the client.
- **Errors:** show learners a useful message; do not swallow errors silently.
- **Formatting:** match the surrounding code. No formatter or linter is configured yet; adding one is a welcome contribution.

## 8. Testing requirements

From the `MEMORA` folder:

```bash
npm test          # all unit tests must pass
npm run build     # type-check and production build must succeed
```

- Add or update tests for any change to scheduling, progress, validation, extraction helpers, or the AI client.
- Do not delete or weaken existing tests to make a change pass.
- Test AI-dependent behavior by injecting a fake `fetch` (see `tests/gemini.test.ts`); do not call the live API in tests.
- For interface changes, check the affected screens manually at desktop and mobile widths, in both themes, and with the keyboard. Describe what you checked in the pull request. There are no automated browser tests yet.

## 9. Pull request workflow

1. Fork the repository and create a branch from `main`.
2. Make your change, with tests and documentation updates where relevant. Update `CHANGELOG.md` under **Unreleased**.
3. Run `npm test` and `npm run build`.
4. Push your branch and open a pull request using the template. Link the related issue and explain what changed and why. Include screenshots for visible changes.
5. CI must pass. Address review comments with new commits; maintainers may squash on merge.

Small, focused pull requests are reviewed faster than large ones.

## 10. Bug reports and feature suggestions

Open a [GitHub issue](https://github.com/rheillunio2-byte/Memora/issues) using the bug report or feature request template.

For bugs include the steps to reproduce, expected and actual behavior, your browser, OS and Node version, and the file type involved if it is a document problem. Remove any private document content from screenshots and logs. For features, describe the problem it solves for learners before the proposed solution.

## 11. Security

- **Never** include API keys or private study material in issues, pull requests, or screenshots.
- To report a vulnerability, please **do not open a public issue**. Use GitHub's private vulnerability reporting on the repository's **Security** tab if it is enabled, or contact the maintainer through the contact details on the [maintainer's GitHub profile](https://github.com/rheillunio2-byte).
- Known limitation: the API currently has no authentication or rate limiting (see the README). Improvements here are welcome.

## 12. Code of conduct

Be respectful, patient, and constructive. Assume good intent, give specific and kind feedback, and welcome newcomers and learners of every background. Harassment, discrimination, or personal attacks are not acceptable, and maintainers may remove comments or contributions that violate this and restrict participation. The repository does not yet include a separate code of conduct file; adopting the [Contributor Covenant](https://www.contributor-covenant.org/) is a welcome contribution.

---

By contributing, you agree that your contributions will be licensed under the project's [MIT License](LICENSE).
