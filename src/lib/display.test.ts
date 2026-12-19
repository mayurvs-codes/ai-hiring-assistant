import { describe, expect, test } from "vitest";
import type { CandidateProfile } from "./schemas";
import { displayName, fileLabel } from "./display";

const profile: CandidateProfile = {
  id: "abcd1234ef56",
  fileName: "01_priya_nair.pdf",
  contentHash: "h",
  name: "Priya Nair",
  skills: [],
  totalYearsExperience: null,
  roles: [],
  education: [],
};

describe("displayName", () => {
  test("shows the real name when blind mode is off", () => {
    expect(displayName(profile, { blind: false, reveal: false })).toBe("Priya Nair");
  });

  test("hides the name in blind mode with a stable anonymous label", () => {
    expect(displayName(profile, { blind: true, reveal: false })).toBe("Candidate ABCD");
  });

  test("reveals the name when asked", () => {
    expect(displayName(profile, { blind: true, reveal: true })).toBe("Priya Nair");
  });

  test("falls back to the file name when no name was detected", () => {
    expect(displayName({ ...profile, name: null }, { blind: false, reveal: false })).toBe(
      "01_priya_nair.pdf",
    );
  });
});

describe("fileLabel", () => {
  test("hides the file name in blind mode because it often contains the name", () => {
    expect(fileLabel(profile, { blind: true, reveal: false })).toBeNull();
  });

  test("shows the file name otherwise", () => {
    expect(fileLabel(profile, { blind: false, reveal: false })).toBe("01_priya_nair.pdf");
    expect(fileLabel(profile, { blind: true, reveal: true })).toBe("01_priya_nair.pdf");
  });
});
