<div align="center">

# AI Hiring Assistant

**Find the right people, and see exactly why.**

Turn a job description into a rubric you control, rank a batch of resumes with evidence quoted straight from each one, then publish the job where it will reach the right candidates.

![Next.js 16](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white)
![React 19](https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![Tailwind CSS 4](https://img.shields.io/badge/Tailwind-4-06B6D4?logo=tailwindcss&logoColor=white)
![Tests](https://img.shields.io/badge/tests-264%20passing-0F766E)
![LLM](https://img.shields.io/badge/LLM-Gemini%20%7C%20Claude-8B5CF6)
![Runs offline](https://img.shields.io/badge/demo%20mode-no%20API%20key%20needed-10B981)

[Quick start](#quick-start) · [Features](#features) · [How it works](#how-it-works) · [Screenshots](#screenshots) · [API](#api) · [Limitations](#limitations-and-roadmap)

<br />

<img src="docs/screenshots/04-shortlist.jpg" alt="Ranked shortlist showing a score ring, per-criterion ratings and verified quotes from the resume" width="880" />

</div>

<br />

## Why this exists

Resume screening tools usually hand you a score and ask you to trust it. A hiring decision deserves better than that. This project is built around one rule: **a recruiter must be able to check every ranking.**

- Every rating comes with a quote from the resume, and the **code verifies the quote is really there**.
- A missing must-have is a clear, visible reason, not a silently low number.
- The recruiter can edit the rubric, override any rating, and watch the order update instantly.

It was built for the **SuperKreatives Buildathon** (an AI-powered HR agent that analyses resumes against a role and recommends where to post the job).

## Features

| | |
|---|---|
| **Editable rubric** | Paste a job description and get weighted criteria with must-haves marked. Edit, add or remove anything before a single resume is scored. |
| **Evidence-verified scoring** | The model rates each criterion 0 to 3 and quotes the resume. Code checks every quote against the resume text. A rating with no verified quote counts as zero. |
| **Deterministic ranking** | Code, not the model, computes weighted totals, must-have knockouts, gaps and the final order. The same ratings always give the same ranking. |
| **Recruiter in control** | Override any rating (labelled "Adjusted by you"), shortlist or reject, and compare up to three candidates side by side. |
| **Blind mode** | Hides names, emails, phone numbers, links and demographic lines from the scorer and from you, and lets you reveal names afterwards. |
| **Robust batch handling** | Scanned PDFs, corrupt files and duplicates are reported by name and skipped. They never stop the batch. Progress streams live. |
| **Job posting generator** | Turns the same job description into an editable posting (copy as text or Markdown) and recommends boards from a curated list, with a reason for each. |
| **Two LLM providers, plus offline** | Google Gemini (free tier available) or Anthropic Claude. With no key, a deterministic demo scorer keeps the whole flow working. |

## Screenshots

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/01-overview.jpg" alt="Overview tab" /><br /><sub><b>Overview.</b> What it does and how it works.</sub></td>
    <td width="50%"><img src="docs/screenshots/02-role.jpg" alt="Role tab with an editable rubric" /><br /><sub><b>Role.</b> A rubric built from the job description, fully editable.</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/screenshots/03-resumes.jpg" alt="Resumes tab" /><br /><sub><b>Resumes.</b> Drop in PDFs or DOCX files, optionally in blind mode.</sub></td>
    <td width="50%"><img src="docs/screenshots/05-publish.jpg" alt="Publish tab with a generated posting and platform recommendations" /><br /><sub><b>Publish.</b> A ready-to-post listing and where to post it.</sub></td>
  </tr>
</table>

## Quick start

**Requirements:** Node.js 20.9 or newer.

```bash
git clone https://github.com/mayurvs-codes/ai-hiring-assistant.git
cd ai-hiring-assistant
npm install
npm run dev
```

Open <http://localhost:3000>. That's it. With no API key the app runs in **demo mode**: a deterministic keyword scorer stands in for the model, so the whole flow works offline, and a banner in the UI says so.

Try it with the built-in samples: **Get started**, **Use sample JD**, **Build rubric**, **Confirm rubric**, **Use sample resumes**, then **Analyse resumes**. The app moves you to the next tab as you go.

### Use a real model

Copy `.env.example` to `.env.local` and set one key. Gemini has a free tier ([get a key](https://aistudio.google.com/apikey)):

```bash
GEMINI_API_KEY=your-key
```

or Anthropic:

```bash
ANTHROPIC_API_KEY=your-key
```

Restart the dev server after changing the file. The key is read only on the server and is never sent to the browser. `.env.local` is git-ignored.

### Configuration

| Variable | Default | Meaning |
|---|---|---|
| `GEMINI_API_KEY` | empty | Enables live scoring with Gemini |
| `GEMINI_MODEL` | `gemini-3.5-flash-lite` | Gemini model used for every task |
| `ANTHROPIC_API_KEY` | empty | Enables live scoring with Anthropic |
| `ANTHROPIC_MODEL` | `claude-sonnet-5-5` | Anthropic model used for every task |
| `LLM_PROVIDER` | auto | `gemini` or `anthropic`. Only needed when both keys are set |
| `MOCK_MODE` | `false` | Force the offline scorer even if a key is present |
| `MAX_RESUMES_PER_BATCH` | `25` | Resumes per analysis |
| `MAX_FILE_SIZE_MB` | `5` | Per-file upload limit |

## How it works

```mermaid
flowchart LR
    JD[Job description] --> R["/api/rubric<br/>LLM drafts criteria"]
    R --> E[Recruiter edits<br/>and confirms rubric]
    E --> A["/api/analyze<br/>(streams progress)"]
    F[PDF / DOCX resumes] --> P[Parse + safety checks<br/>dedupe, flag unreadable]
    P --> A
    A --> S["LLM rates each criterion 0-3<br/>and quotes the resume"]
    S --> V{Code verifies<br/>every quote}
    V --> K["Code computes totals,<br/>knockouts, gaps, rank"]
    K --> UI[Shortlist with evidence]
    UI -->|override a rating| K
    JD --> G["/api/posting<br/>posting + curated platforms"]
```

### The model rates, the code decides

This is the core design choice. A language model is good at reading a resume and pointing at relevant text. It is a poor judge of arithmetic and consistency. So the work is split:

| The model does | The code does |
|---|---|
| Drafts rubric criteria from the job description | Validates and bounds the rubric (counts, lengths, weights) |
| Rates each criterion 0 to 3 for each resume | Rejects ratings that have no verified quote |
| Returns verbatim quotes as evidence | Checks each quote against the resume text (Unicode-normalised) |
| Writes the job posting and picks boards | Computes weighted totals, must-have knockouts and gaps |
| | Orders candidates and recomputes after every override |
| | Restricts board picks to ids from a curated list |

### Trust and safety

- **Evidence is checked.** A quote that is not found in the resume is shown as "not found, ignored" and does not count.
- **Must-haves are enforced.** A candidate missing a must-have ranks below everyone who meets them all, with the reason shown.
- **Resumes are treated as untrusted input.** Text that looks like a prompt injection is flagged for a human to review, and the scoring prompt tells the model to ignore instructions inside a resume.
- **Uploads are checked.** File signatures are verified, zip-based files are screened for decompression bombs, PDFs are read up to a page cap, and each parse has a timeout.
- **Failures are isolated.** One bad file never fails the batch. It is reported by name.
- **The API is guarded.** Per-client rate limits, request size caps, bounded caches and security headers. Server logs record error types only, never keys or resume content.
- **Blind mode reduces bias signals.** It is a mitigation, not a guarantee. See [Limitations](#limitations-and-roadmap).

## API

| Endpoint | Request | Response |
|---|---|---|
| `POST /api/rubric` | JSON `{ jobDescription }` | The drafted rubric |
| `POST /api/analyze` | `multipart/form-data`: `files` (one or more), `rubric` (JSON string), `blind` (`"true"` or omit) | Server-sent events: `progress`, then `result` or `error` |
| `POST /api/posting` | JSON `{ jobDescription }` | `{ posting, recommendations, mock }` |

`mock` is `true` when the response came from the offline demo scorer.

## Project structure

```text
src/
├── app/
│   ├── api/{rubric,analyze,posting}/   Route handlers
│   ├── globals.css                     Design tokens, buttons, fields, motion
│   └── page.tsx                        App shell
├── components/                         Tabs, Workspace, Shortlist, CandidateCard, ScoreRing, ...
└── lib/
    ├── parsing/                        PDF and DOCX to text, safety checks, dedupe
    ├── rubric/                         Job description to rubric, pure edit helpers
    ├── scoring/                        Prompts, quote verification, ranking, blind redaction, overrides
    ├── posting/                        Posting generation, curated platforms, recommendation rules
    ├── llm/                            Gemini and Anthropic clients, offline mock, structured-output retry
    └── client/                         Browser-side upload, streaming and HTTP helpers
fixtures/                               14 synthetic resumes, a sample job description, expected results
scripts/                                Regenerates the fixture PDFs and DOCX files
docs/screenshots/                       Images used in this README
```

## Development

```bash
npm test             # 264 tests (Vitest)
npm run typecheck    # tsc --noEmit
npm run lint         # ESLint
npm run build        # production build
npm run fixtures:build   # regenerate the synthetic sample resumes
```

The scoring core (verification, ranking, overrides, blind redaction, parsing safety) is covered by unit tests, so ranking behaviour is checked without calling a model.

**Sample data.** `fixtures/` holds 14 fictional resumes built to exercise the edge cases: a strong match, a candidate who is missing a must-have, a keyword-stuffed resume, a scanned image-only PDF and a duplicate. All names and details are made up.

## Deployment

Any Node host works, for example Vercel.

1. Import the repo.
2. Set `GEMINI_API_KEY` (or `ANTHROPIC_API_KEY`) in the host's environment settings. Never commit it.
3. Deploy.

> [!WARNING]
> The app has rate limiting but **no login**. If you deploy with a live key, anyone with the URL can spend it. Put it behind your own access control, or deploy without a key and let it run in demo mode.

## Limitations and roadmap

**Known limitations**

- Scanned (image-only) PDFs are detected and flagged as unreadable. There is no OCR.
- Demo mode uses keyword overlap. It shows the flow, but a real model reads far better.
- Blind mode redacts names, emails, phone numbers, links and a few common demographic phrases. It reduces bias signals but cannot remove them all, and the real name is still present in the data the browser receives (the interface hides it).
- Very long resumes are only partly read, and the card says so.
- The platform list is hand-maintained. Confirm pricing on each site.
- The tool supports a hiring decision. It should not make one. Always review the evidence.

**Roadmap**

- [ ] OCR for scanned resumes
- [ ] Server-side blind mode, so real names never reach the browser
- [ ] Sign-in for deployed copies
- [ ] Export the shortlist to CSV and PDF
- [ ] Save and reopen past analyses

## Built with AI assistance

This project was built with AI coding tools, as the buildathon allows. In the interest of being clear about it:

- **AI-written:** most of the code, tests and this documentation were written by [Claude Code](https://claude.com/claude-code) (Anthropic) working from my direction.
- **My direction and decisions:** the problem scope, the product decisions (evidence-verified scoring, the editable rubric, blind mode, adding Gemini support), the UI direction, reviewing the output, and running and testing the app.
- **AI at runtime:** Gemini or Claude, whichever key is configured, drafts rubrics, rates resumes and writes postings. Ranking itself is done in code, as described above.

## Acknowledgements

Built for the SuperKreatives Buildathon on Unstop. Next.js, React, Tailwind CSS, Zod, `pdf-parse` and `mammoth` do much of the heavy lifting. The resumes in `fixtures/` are fictional.
