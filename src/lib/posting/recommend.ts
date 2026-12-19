import type { PlatformRecommendation, Posting } from "../schemas";
import type { Platform } from "./platforms";

const FOCUS_KEYWORDS: Record<string, RegExp> = {
  tech: /\b(engineer|engineering|software|developer|typescript|javascript|python|api|full-stack|llm|devops)\b/,
  startups: /\b(startup|start-up|early-stage|founder|seed)\b/,
  finance: /\b(mortgage|fintech|finance|financial|bank|banking|lending|insurance)\b/,
  remote: /\b(remote|distributed|work from anywhere)\b/,
  design: /\b(designer|ux|ui design|product design)\b/,
  enterprise: /\b(enterprise|corporate|senior|manager|director)\b/,
  freelance: /\b(freelance|contract|contractor)\b/,
};

const REGION_KEYWORDS: Record<string, RegExp> = {
  india: /\bindia\b/,
  us: /\b(us|usa|united states)\b/,
};

const REMOTE_ONLY_BONUS = 3;
const REMOTE_ONLY_PENALTY = 10;
const REGION_MISMATCH_PENALTY = 3;
const COST_BONUS = { free: 0.5, freemium: 0.25, paid: 0 } as const;

function postingText(posting: Posting): string {
  return [posting.title, posting.summary, ...posting.responsibilities, ...posting.requirements, ...posting.niceToHave]
    .join(" ")
    .toLowerCase();
}

function matchedTags(text: string): Set<string> {
  const tags = new Set(["general"]);
  for (const [tag, pattern] of Object.entries(FOCUS_KEYWORDS)) {
    if (pattern.test(text)) tags.add(tag);
  }
  return tags;
}

function regionMismatch(platform: Platform, text: string): boolean {
  if (platform.regions.includes("global")) return false;
  return !platform.regions.some((r) => REGION_KEYWORDS[r]?.test(text) ?? text.includes(r));
}

function scorePlatform(platform: Platform, tags: Set<string>, text: string) {
  const overlap = platform.focus.filter((f) => tags.has(f));
  const remote = tags.has("remote");
  let score = overlap.reduce((sum, f) => sum + (f === "general" ? 1 : 2), 0);
  if (platform.remoteOnly) score += remote ? REMOTE_ONLY_BONUS : -REMOTE_ONLY_PENALTY;
  if (remote && platform.remoteFriendly) score += 1;
  if (regionMismatch(platform, text)) score -= REGION_MISMATCH_PENALTY;
  score += COST_BONUS[platform.cost];
  return { platform, score, overlap };
}

/** Deterministic, rule-based picks. Used when the model's recommendations are missing or unusable. */
export function fallbackRecommendations(
  posting: Posting,
  platforms: readonly Platform[],
  max: number,
): PlatformRecommendation[] {
  const text = postingText(posting);
  const tags = matchedTags(text);
  return platforms
    .map((p) => scorePlatform(p, tags, text))
    .sort((a, b) => b.score - a.score || a.platform.id.localeCompare(b.platform.id))
    .slice(0, max)
    .map(({ platform, overlap }) => {
      const fits = overlap.filter((f) => f !== "general");
      const why = fits.length > 0 ? `Matches this role (${fits.join(", ")}).` : "Broad reach for general roles.";
      return { platformId: platform.id, rationale: `${why} ${platform.audience}` };
    });
}

/** Keep only picks that name a real platform, once each, up to `max`. Never trusts model-supplied ids. */
export function resolveRecommendations(
  picks: readonly PlatformRecommendation[],
  platforms: readonly Platform[],
  max: number,
): PlatformRecommendation[] {
  const known = new Set(platforms.map((p) => p.id));
  const seen = new Set<string>();
  const out: PlatformRecommendation[] = [];
  for (const pick of picks) {
    if (!known.has(pick.platformId) || seen.has(pick.platformId)) continue;
    seen.add(pick.platformId);
    out.push(pick);
    if (out.length === max) break;
  }
  return out;
}
