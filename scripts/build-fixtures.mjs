// Generates fixtures/ from scripts/fixture-data.mjs. Run: npm run fixtures:build
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import PDFDocument from "pdfkit";
import { Document, Packer, Paragraph } from "docx";
import { jobDescription, resumes } from "./fixture-data.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outDir = path.join(root, "fixtures");
const resumeDir = path.join(outDir, "resumes");

function resolveText(resume) {
  if (resume.text) return resume.text;
  if (resume.duplicateOf) {
    const original = resumes.find((r) => r.id === resume.duplicateOf);
    if (!original?.text) throw new Error(`Bad duplicateOf on ${resume.id}`);
    return original.text;
  }
  return null;
}

function writePdf(file, text) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 50 });
    const stream = fs.createWriteStream(file);
    stream.on("finish", resolve);
    stream.on("error", reject);
    doc.pipe(stream);
    if (text) {
      doc.fontSize(11).text(text, { lineGap: 3 });
    } else {
      // Image-only look-alike: shapes but no text layer, like a scanned page.
      for (let i = 0; i < 25; i++) {
        doc.rect(50, 60 + i * 24, 480 - (i % 5) * 40, 8).fill("#333333");
      }
    }
    doc.end();
  });
}

async function writeDocx(file, text) {
  const paragraphs = text.split("\n").map((line) => new Paragraph(line));
  const doc = new Document({ sections: [{ children: paragraphs }] });
  fs.writeFileSync(file, await Packer.toBuffer(doc));
}

fs.mkdirSync(resumeDir, { recursive: true });
fs.writeFileSync(path.join(outDir, "job-description.txt"), jobDescription + "\n");

const expected = [];
for (const resume of resumes) {
  const file = path.join(resumeDir, resume.file);
  const text = resolveText(resume);
  if (resume.format === "docx") await writeDocx(file, text);
  else await writePdf(file, text);
  expected.push({
    id: resume.id,
    file: resume.file,
    format: resume.format,
    tier: resume.tier,
    ...(resume.duplicateOf ? { duplicateOf: resume.duplicateOf } : {}),
    readable: text !== null,
  });
}
fs.writeFileSync(
  path.join(outDir, "expected.json"),
  JSON.stringify({ resumes: expected }, null, 2) + "\n",
);
// Also publish the resumes so the app's "Use sample resumes" button can fetch them.
const publicDir = path.join(root, "public", "sample-resumes");
fs.rmSync(publicDir, { recursive: true, force: true });
fs.mkdirSync(publicDir, { recursive: true });
for (const resume of resumes) {
  fs.copyFileSync(path.join(resumeDir, resume.file), path.join(publicDir, resume.file));
}
fs.writeFileSync(
  path.join(publicDir, "manifest.json"),
  JSON.stringify({ files: resumes.map((r) => r.file) }, null, 2) + "\n",
);
console.log(`Wrote ${resumes.length} resumes to ${resumeDir} and ${publicDir}`);
