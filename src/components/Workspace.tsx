"use client";

import { useState, type ReactNode } from "react";
import type { AnalysisResult } from "@/lib/client/analyze";
import type { Rubric } from "@/lib/schemas";
import { Overview } from "./Overview";
import { PostingStep } from "./PostingStep";
import { RubricStep } from "./RubricStep";
import { Shortlist } from "./Shortlist";
import { TabBar, TabPanel, type TabDef } from "./Tabs";
import { UploadStep } from "./UploadStep";

type TabId = "overview" | "role" | "resumes" | "shortlist" | "publish";

function Page({ title, intro, children }: { title: string; intro: string; children: ReactNode }) {
  return (
    <div className="card space-y-5 p-6 sm:p-8">
      <header>
        <h2 className="text-2xl font-semibold tracking-tight">{title}</h2>
        <p className="mt-1 text-muted">{intro}</p>
      </header>
      {children}
    </div>
  );
}

/** The whole recruiter flow as tabs: role rubric, resume upload, ranked shortlist, then the job posting. */
export function Workspace() {
  const [tab, setTab] = useState<TabId>("overview");
  const [rubric, setRubric] = useState<Rubric | null>(null);
  const [files, setFiles] = useState<File[]>([]);
  // The result is stored with the rubric it was scored against, so a late or older result can
  // never be ranked under a different rubric.
  const [scored, setScored] = useState<{ result: AnalysisResult; rubric: Rubric } | null>(null);
  const result = scored && scored.rubric === rubric ? scored.result : null;
  const [jobDescription, setJobDescription] = useState("");

  const tabs: readonly TabDef<TabId>[] = [
    { id: "overview", label: "Overview", icon: "home" },
    { id: "role", label: "Role", icon: "role", badge: rubric ? "✓" : undefined },
    {
      id: "resumes",
      label: "Resumes",
      icon: "upload",
      badge: files.length > 0 ? String(files.length) : undefined,
      lockedReason: rubric ? undefined : "Confirm the role rubric first",
    },
    {
      id: "shortlist",
      label: "Shortlist",
      icon: "trophy",
      badge: result ? String(result.ranked.length) : undefined,
      lockedReason: result ? undefined : "Analyse some resumes first",
    },
    {
      id: "publish",
      label: "Publish",
      icon: "send",
      lockedReason: rubric && jobDescription ? undefined : "Add a job description first",
    },
  ];
  // A tab that locks again (for example after the rubric changes) falls back to the role tab.
  const active = tabs.find((t) => t.id === tab)?.lockedReason ? "role" : tab;

  return (
    <>
      <TabBar tabs={tabs} active={active} onChange={setTab} label="Hiring workflow" />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        <TabPanel id="overview" active={active === "overview"}>
          <Overview
            onStart={() => setTab("role")}
            steps={[
              { title: "Define the role", text: "Paste a job description and get an editable scoring rubric.", done: rubric !== null },
              { title: "Add resumes", text: "Upload PDFs or DOCX files, or try the sample batch.", done: result !== null },
              { title: "Review the shortlist", text: "See ranked candidates with the quotes behind every score.", done: false },
              { title: "Publish the job", text: "Generate a posting and see where to publish it.", done: false },
            ]}
          />
        </TabPanel>
        <TabPanel id="role" active={active === "role"}>
          <Page title="Define the role" intro="Paste the job description. The rubric you confirm is what every resume is scored against.">
            <RubricStep
              onJobDescription={setJobDescription}
              onConfirmed={(confirmed) => {
                setRubric(confirmed);
                setScored(null);
                setTab("resumes");
              }}
            />
          </Page>
        </TabPanel>
        <TabPanel id="resumes" active={active === "resumes"}>
          {rubric && (
            <Page title="Add resumes" intro="Drop in a batch. Each one is read, scored per criterion and checked for real evidence.">
              <UploadStep
                rubric={rubric}
                files={files}
                onFilesChange={setFiles}
                onResult={(r) => {
                  setScored({ result: r, rubric });
                  setTab("shortlist");
                }}
              />
            </Page>
          )}
        </TabPanel>
        <TabPanel id="shortlist" active={active === "shortlist"}>
          {rubric && result && (
            <Page title="Review the shortlist" intro="Open any candidate to see why they ranked where they did. Override a rating and the order updates.">
              <Shortlist key={result.ranked.map((r) => r.profile.id).join()} result={result} rubric={rubric} />
            </Page>
          )}
        </TabPanel>
        <TabPanel id="publish" active={active === "publish"}>
          {rubric && jobDescription && (
            <Page title="Publish the job" intro="Turn the job description into a ready-to-post listing and see which platforms fit.">
              <PostingStep jobDescription={jobDescription} />
            </Page>
          )}
        </TabPanel>
      </main>
    </>
  );
}
