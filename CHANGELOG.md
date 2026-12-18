# Changelog

All notable changes to MEMORA are documented here.

## [Unreleased]

### Fixed
- `npm run build` failed with TS2307 on the PDF worker import; added Vite client types (`src/vite-env.d.ts`).
- Gemini API key was sent in the request URL; it is now sent in the `x-goog-api-key` header.
- Browser storage quota errors no longer crash the app on save.

### Added
- AI output validation (`server/validate.ts`): MCQ answer keys must match a choice, exactly four distinct choices, true/false normalisation, unsupported and duplicate questions/cards removed, malformed JSON tolerated.
- Resilient Gemini client (`server/gemini.ts`): 60 s timeout, retry with backoff on 429/5xx/timeouts/malformed JSON, clear errors for missing or rejected keys.
- Upload pre-checks (type, empty, 20 MB limit), password-protected/corrupted PDF, DOCX and PPTX messages, and a "no readable text / scanned PDF" message.
- Duplicate study-set detection based on a normalised source fingerprint.
- Error handler for oversized or malformed API requests; optional `CORS_ORIGIN` setting.
- Tests for validation, the Gemini client, and source utilities (30 tests total).
- `.gitignore`, `MEMORA/.env.example`, GitHub Actions CI, issue and pull request templates.
- Locally generated animated README and CONTRIBUTING headers (`assets/headers/`).

### Changed
- README and CONTRIBUTING rewritten; external banner services removed.
- PPTX slides are labelled `[Slide N]` in extracted text.
