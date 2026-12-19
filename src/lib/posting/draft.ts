import type { Posting } from "../schemas";

type Section = "about" | "responsibilities" | "requirements" | "niceToHave" | "benefits";

const HEADINGS: readonly [Section, RegExp][] = [
  ["about", /^(about( the)? (role|us|company|team)|overview|summary|the role)\b/i],
  ["responsibilities", /^(responsibilities|key responsibilities|what you.?ll do|what you will do|duties)\b/i],
  ["niceToHave", /^(nice[ -]to[ -]have|bonus( points)?|preferred|good to have)\b/i],
  ["requirements", /^(requirements|qualifications|what we.?re looking for|what you.?ll bring|must[ -]have)\b/i],
  ["benefits", /^(benefits|perks|what we offer|compensation)\b/i],
];

const BULLET = /^\s*(?:[-\u2022*\u00B7]|\d+[.)])\s+(.*\S)\s*$/;
const MAX_HEADING_CHARS = 50;
const MAX_TITLE_CHARS = 80;
const MAX_SUMMARY_CHARS = 400;

const BENEFITS_PLACEHOLDER = "[Add your compensation and benefits here]";
const SUMMARY_PLACEHOLDER = "[Add a short summary of the role]";

function headingOf(line: string): Section | null {
  const trimmed = line.trim().replace(/:$/, "");
  if (BULLET.test(line) || trimmed.length === 0 || trimmed.length > MAX_HEADING_CHARS) return null;
  return HEADINGS.find(([, pattern]) => pattern.test(trimmed))?.[0] ?? null;
}

/**
 * Rule-based structuring of a job description. Never invents content: anything the JD does not
 * state is left as a clearly marked placeholder for the recruiter to fill in.
 */
export function draftPostingFromJd(jd: string): Posting {
  const lines = jd.split("\n");
  const titleAt = lines.findIndex((l) => l.trim().length > 0);
  const title = titleAt === -1 ? "Open role" : lines[titleAt].trim().slice(0, MAX_TITLE_CHARS);

  const buckets: Record<Section, string[]> = {
    about: [],
    responsibilities: [],
    requirements: [],
    niceToHave: [],
    benefits: [],
  };
  let current: Section = "about";

  for (const line of lines.slice(titleAt + 1)) {
    const heading = headingOf(line);
    if (heading) {
      current = heading;
      continue;
    }
    const bullet = line.match(BULLET)?.[1];
    if (bullet) buckets[current].push(bullet);
    else if (line.trim() && current === "about") buckets.about.push(line.trim());
  }

  const rest = lines.slice(titleAt + 1).join(" ").replace(/\s+/g, " ").trim();
  const summary = (buckets.about.join(" ") || rest).slice(0, MAX_SUMMARY_CHARS).trim();

  return {
    title,
    summary: summary || SUMMARY_PLACEHOLDER,
    responsibilities: buckets.responsibilities.length > 0 ? buckets.responsibilities : ["[Add responsibilities]"],
    requirements: buckets.requirements.length > 0 ? buckets.requirements : ["[Add requirements]"],
    niceToHave: buckets.niceToHave,
    benefits: buckets.benefits.length > 0 ? buckets.benefits : [BENEFITS_PLACEHOLDER],
  };
}
