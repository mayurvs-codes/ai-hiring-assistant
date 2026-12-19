# Demo video script (about 100 seconds)

Record with the app running (`npm run dev`). Have the sample JD and sample resumes ready. Say your own name and background in the first line.

| Time | On screen | Say |
|---|---|---|
| 0:00 | You, or the app title | "Hi, I'm <your name>. I built an AI hiring assistant that doesn't just score resumes. It shows a recruiter why." |
| 0:10 | Click **Use sample JD**, **Build rubric** | "Paste a job description and it builds a weighted rubric with must-haves. The recruiter can edit it before anything is scored." |
| 0:25 | Edit one weight, **Confirm rubric** | "The rubric is the contract. Every candidate is judged against the same criteria." |
| 0:35 | **Use sample resumes**, **Analyse** | "Fourteen resumes, including a duplicate and a scanned PDF. Bad files are flagged by name and never block the batch." |
| 0:50 | Shortlist appears; open top card, "Why this rank?" | "Ranked with a score, the reason for each pick, and quotes from the resume. The code checks every quote is really in the resume. The model suggests, the code decides." |
| 1:05 | Show a knocked-out candidate | "Missing a must-have means a clear reason, not a hidden low score." |
| 1:12 | Override a rating; rank changes. Toggle blind mode | "The recruiter stays in control. Overrides re-rank instantly. Blind mode hides names to reduce bias." |
| 1:25 | Publish step: **Generate posting**, show platforms | "Same job description becomes a ready-to-post listing, plus the best boards with a reason for each." |
| 1:38 | Back to the title | "Runs with zero setup, tested, and grounded in evidence. Thanks." |

## Before you record
- Set `ANTHROPIC_API_KEY` in `.env.local` if you want live-model results. Otherwise the demo banner shows, which is fine; say so.
- Use only the bundled sample resumes (all fictional).

## Submission checklist (you do these)
- [ ] Push the repo to GitHub (check `.env.local` is not committed).
- [ ] Fresh clone test: `npm install`, `npm run dev`, run the flow.
- [ ] Record and upload the 1-2 minute video.
- [ ] Submit the repo and video on Unstop before Sun 20 Dec 2026, 10:00 AM IST.
