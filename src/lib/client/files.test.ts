import { describe, expect, test } from "vitest";
import { addFiles } from "./files";

const f = (name: string, size = 10) => new File(["x".repeat(size)], name);

describe("addFiles", () => {
  test("adds supported files and keeps existing ones first", () => {
    const { files } = addFiles([f("a.pdf")], [f("b.docx")]);
    expect(files.map((x) => x.name)).toEqual(["a.pdf", "b.docx"]);
  });

  test("skips unsupported types and says so", () => {
    const { files, notices } = addFiles([], [f("a.pdf"), f("notes.txt"), f("pic.png")]);
    expect(files).toHaveLength(1);
    expect(notices.join(" ")).toMatch(/2 files? skipped.*PDF or DOCX/i);
  });

  test("accepts extensions regardless of case", () => {
    expect(addFiles([], [f("A.PDF"), f("B.Docx")]).files).toHaveLength(2);
  });

  test("skips a file that is already in the list", () => {
    const { files, notices } = addFiles([f("a.pdf", 10)], [f("a.pdf", 10)]);
    expect(files).toHaveLength(1);
    expect(notices.join(" ")).toMatch(/already added/i);
  });

  test("keeps same-named files of a different size", () => {
    expect(addFiles([f("a.pdf", 10)], [f("a.pdf", 20)]).files).toHaveLength(2);
  });

  test("stops at the maximum and says how many were left out", () => {
    const incoming = Array.from({ length: 5 }, (_, i) => f(`r${i}.pdf`));
    const { files, notices } = addFiles([], incoming, 3);
    expect(files).toHaveLength(3);
    expect(notices.join(" ")).toMatch(/2 .*not added.*limit of 3/i);
  });

  test("does not mutate the existing list", () => {
    const existing = [f("a.pdf")];
    addFiles(existing, [f("b.pdf")]);
    expect(existing).toHaveLength(1);
  });

  test("returns no notices when everything was added", () => {
    expect(addFiles([], [f("a.pdf")]).notices).toEqual([]);
  });
});
