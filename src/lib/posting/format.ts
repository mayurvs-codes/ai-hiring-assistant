import type { Posting } from "../schemas";

interface Section {
  readonly heading: string;
  readonly items: readonly string[];
}

function sectionsOf(posting: Posting): Section[] {
  return [
    { heading: "Responsibilities", items: posting.responsibilities },
    { heading: "Requirements", items: posting.requirements },
    { heading: "Nice to have", items: posting.niceToHave },
    { heading: "Benefits", items: posting.benefits },
  ].filter((s) => s.items.length > 0);
}

const bullets = (items: readonly string[]) => items.map((i) => `- ${i}`).join("\n");

/** Plain text, ready to paste into any job board form. */
export function postingToText(posting: Posting): string {
  const parts = [posting.title, posting.summary];
  for (const s of sectionsOf(posting)) parts.push(`${s.heading}\n${bullets(s.items)}`);
  return parts.join("\n\n") + "\n";
}

export function postingToMarkdown(posting: Posting): string {
  const parts = [`# ${posting.title}`, posting.summary];
  for (const s of sectionsOf(posting)) parts.push(`## ${s.heading}\n${bullets(s.items)}`);
  return parts.join("\n\n") + "\n";
}
