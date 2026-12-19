import { postingSchema, type Posting } from "../schemas";
import { platformSchema, type Platform } from "./platforms";

const JD_START = 'Job description:\n"""\n';
const JD_END = '\n"""';
const POSTING_PREFIX = "POSTING_JSON: ";
const PLATFORMS_PREFIX = "PLATFORMS_JSON: ";

export const POSTING_SYSTEM_PROMPT = `You are a recruiting copywriter. Turn a job description into a clear, ready-to-publish job posting.
Rules:
- Use ONLY facts stated in the job description. Never invent salary, perks, locations, team size or company details.
- If the JD states no benefits or compensation, return benefits as ["[Add your compensation and benefits here]"].
- Write in plain, inclusive language. Avoid age, gender or nationality preferences and avoid clichés such as "rockstar" or "ninja".
- title: a standard job title. summary: 2-3 sentences. responsibilities and requirements: short bullet strings.
- Reply with ONLY a JSON object: {"title": string, "summary": string, "responsibilities": string[], "requirements": string[], "niceToHave": string[], "benefits": string[]}`;

export const PLATFORMS_SYSTEM_PROMPT = `You advise on where to publish a job posting.
Rules:
- Choose 3 to 5 platforms, best first, ONLY from the supplied list, using the exact "id" values.
- Base every rationale on the posting and the platform's audience. One sentence each.
- Do not claim prices, candidate counts or guarantees.
- Reply with ONLY a JSON object: {"recommendations": [{"platformId": string, "rationale": string}]}`;

export function buildPostingPrompt(jobDescription: string): string {
  return `${JD_START}${jobDescription.replaceAll('"""', "'''")}${JD_END}`;
}

export function parsePostingPrompt(prompt: string): string | null {
  const start = prompt.indexOf(JD_START);
  if (start === -1) return null;
  const bodyStart = start + JD_START.length;
  const end = prompt.indexOf(JD_END, bodyStart);
  return end === -1 ? null : prompt.slice(bodyStart, end);
}

export function buildPlatformsPrompt(posting: Posting, platforms: readonly Platform[]): string {
  return `${POSTING_PREFIX}${JSON.stringify(posting)}\n${PLATFORMS_PREFIX}${JSON.stringify(platforms)}`;
}

function jsonAfter(prompt: string, prefix: string): unknown {
  const start = prompt.indexOf(prefix);
  if (start === -1) return undefined;
  const from = start + prefix.length;
  const newline = prompt.indexOf("\n", from);
  try {
    return JSON.parse(prompt.slice(from, newline === -1 ? undefined : newline));
  } catch {
    return undefined;
  }
}

export function parsePlatformsPrompt(prompt: string): { posting: Posting; platforms: Platform[] } | null {
  const posting = postingSchema.safeParse(jsonAfter(prompt, POSTING_PREFIX));
  const platforms = platformSchema.array().safeParse(jsonAfter(prompt, PLATFORMS_PREFIX));
  return posting.success && platforms.success ? { posting: posting.data, platforms: platforms.data } : null;
}
