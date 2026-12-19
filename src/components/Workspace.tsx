"use client";

import { useState, type ReactNode } from "react";
import type { AnalysisResult } from "@/lib/client/analyze";
import type { Rubric } from "@/lib/schemas";
import { PostingStep } from "./PostingStep";
import { RubricStep } from "./RubricStep";
import { Shortlist } from "./Shortlist";
import { UploadStep } from "./UploadStep";

function Step({ number, title, children }: { number: number; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={`step-${number}`} className="space-y-4">
      <h2 id={`step-${number}`} className="text-xl font-semibold">
        <span className="mr-2 text-zinc-400">{number}.</span>
        {title}
      </h2>
      {children}
    </section>
  );
}

/** The whole recruiter flow: role rubric, resume upload, then the ranked shortlist. */
export function Workspace() {
  const [rubric, setRubric] = useState<Rubric | null>(null);
  const [files, setFiles] = useState<File[]>([]);
  // The result is stored with the rubric it was scored against, so a late or older result can
  // never be ranked under a different rubric.
  const [scored, setScored] = useState<{ result: AnalysisResult; rubric: Rubric } | null>(null);
  const result = scored && scored.rubric === rubric ? scored.result : null;
  const [jobDescription, setJobDescription] = useState("");

  return (
    <div className="space-y-12">
      <Step number={1} title="Define the role">
        <RubricStep
          onJobDescription={setJobDescription}
          onConfirmed={(confirmed) => {
            setRubric(confirmed);
            setScored(null);
          }}
        />
      </Step>
      {rubric && (
        <Step number={2} title="Add resumes">
          <UploadStep rubric={rubric} files={files} onFilesChange={setFiles} onResult={(r) => setScored({ result: r, rubric })} />
        </Step>
      )}
      {rubric && result && (
        <Step number={3} title="Review the shortlist">
          <Shortlist key={result.ranked.map((r) => r.profile.id).join()} result={result} rubric={rubric} />
        </Step>
      )}
      {rubric && jobDescription && (
        <Step number={result ? 4 : 3} title="Publish the job">
          <PostingStep jobDescription={jobDescription} />
        </Step>
      )}
    </div>
  );
}
