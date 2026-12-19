import type { CandidateProfile } from "./schemas";

export interface DisplayOptions {
  readonly blind: boolean;
  /** In blind mode, the recruiter may choose to reveal identities. */
  readonly reveal: boolean;
}

const ANONYMOUS_ID_CHARS = 4;
const hidden = ({ blind, reveal }: DisplayOptions) => blind && !reveal;

export function displayName(profile: CandidateProfile, options: DisplayOptions): string {
  if (hidden(options)) return `Candidate ${profile.id.slice(0, ANONYMOUS_ID_CHARS).toUpperCase()}`;
  return profile.name ?? profile.fileName;
}

/** File names often contain the candidate's name, so they are hidden along with it. */
export function fileLabel(profile: CandidateProfile, options: DisplayOptions): string | null {
  return hidden(options) ? null : profile.fileName;
}

export const RATING_LABELS = ["No evidence", "Weak", "Solid", "Strong"] as const;
