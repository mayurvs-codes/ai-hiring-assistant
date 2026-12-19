# AI Hiring Assistant

An AI-powered HR agent for the SuperKreatives Buildathon. Give it a job description and a batch of resumes. It builds an editable scoring rubric, ranks the candidates, and shows the evidence behind every rank. It can also turn the same job description into a ready-to-publish posting and suggest where to post it.

## Run it (no setup)

```powershell
npm install
npm run dev
```

Open http://localhost:3000. Without an API key the app runs in **demo mode**: a deterministic keyword-based scorer stands in for the model, so the whole flow works offline. A banner in the UI says when demo mode is on.

Click **Use sample JD**, then **Build rubric**, **Confirm rubric**, **Use sample resumes** and **Analyse**.

### Use the real model

Copy `.env.example` to `.env.local` and set one provider key. Google Gemini has a free tier:

```
GEMINI_API_KEY=your-key
```

or Anthropic:

```
ANTHROPIC_API_KEY=your-key
```

The key is only read on the server and is never sent to the browser. Set `MOCK_MODE=true` to force demo mode even with a key.

| Variable | Default | Meaning |
|---|---|---|
| `GEMINI_API_KEY` | empty | Enables live scoring with Gemini |
| `GEMINI_MODEL` | `gemini-3.5-flash-lite` | Gemini model used for all tasks |
| `ANTHROPIC_API_KEY` | empty | Enables live scoring with Anthropic |
| `ANTHROPIC_MODEL` | `claude-sonnet-5-5` | Anthropic model used for all tasks |
| `LLM_PROVIDER` | auto | `anthropic` or `gemini`; only needed when both keys are set |
| `MOCK_MODE` | `false` | Force the offline scorer |
| `MAX_RESUMES_PER_BATCH` | `25` | Resumes per analysis |
| `MAX_FILE_SIZE_MB` | `5` | Per-file upload limit |

## The recruiter workflow

1. **Rubric.** Paste a job description. The app extracts weighted criteria and marks which are must-haves. You can edit, add or remove criteria before anything is scored.
2. **Upload.** Drop PDF or DOCX resumes (or load the bundled samples). Optional **blind mode** hides names and identity details while scoring and reviewing.
3. **Shortlist.** Candidates are ranked with a score, a plain-language reason for each pick, and a reason for each gap. You can shortlist or reject, compare up to three side by side, and override any criterion rating. The ranking recomputes immediately.
4. **Publish.** Generate a job posting from the same description, edit it, copy it as text or Markdown, and see which job boards fit, with a reason for each.

## How it works

The design goal is that a recruiter can **trust and check** every ranking.

- **The model rates, the code decides.** For each resume the model returns a 0-3 rating per criterion plus verbatim quotes from the resume. Code then checks each quote against the resume text. A rating above zero with no verified quote counts as zero. Code computes the weighted total, the must-have knockouts, the gaps and the final order. The model never sets a rank.
- **Evidence is visible.** Every rating shows its quotes, marked verified or not found.
- **Must-haves are enforced.** A candidate missing a must-have is ranked below everyone who meets them all, with the reason shown.
- **Recruiter stays in control.** Rubric edits, rating overrides and decisions are all manual, and overrides are labelled "Adjusted by you".
- **Failures are isolated.** A corrupt, scanned or duplicate file is reported by name and skipped. It never stops the batch.
- **Platform advice is grounded.** Recommended boards come from a curated list. The model can only pick ids from that list, and anything else is dropped. If the model's answer is unusable, a deterministic fallback is used.

```
src/lib/parsing    PDF/DOCX to text, duplicate detection, readability checks
src/lib/rubric     job description to rubric, pure edit helpers
src/lib/scoring    prompts, quote verification, ranking, blind redaction, overrides, batch analysis
src/lib/posting    posting generation, curated platform list, recommendation rules
src/lib/llm        Anthropic client, offline mock, structured-output retry
src/app/api        /api/rubric, /api/analyze (streams progress), /api/posting
src/components     recruiter UI
```

## Tests and checks

```powershell
npm test            # vitest
npm run typecheck
npm run lint
npm run build
```

Regenerate the synthetic sample resumes (all fictional) with `npm run fixtures:build`.

## Limitations

- Scanned (image-only) PDFs are detected and flagged as unreadable. There is no OCR.
- Demo mode uses keyword overlap. It is good enough to demonstrate the flow, but a real model reads far better.
- Blind mode redacts names, emails, phone numbers and links, plus a few common demographic phrases. It reduces bias signals, it does not remove all of them.
- The tool supports a hiring decision. It should not make it. Always review the evidence.
- There is no login or rate limiting, so deploy it behind your own access control if the API key is live.
- The platform list is hand-maintained. Confirm pricing on each site.
