"use client";

import { useState } from "react";
import { SAMPLE_JOB_DESCRIPTION } from "@/lib/sample-jd";
import type { Rubric } from "@/lib/schemas";
import { RubricEditor } from "./RubricEditor";

interface RubricResponse {
  rubric?: Rubric;
  mock?: boolean;
  error?: string;
}

interface Props {
  /** Called with the rubric when the recruiter confirms it, and with null whenever it changes again. */
  onConfirmed?: (rubric: Rubric | null) => void;
  /** Called with the job description text once a rubric was built from it. */
  onJobDescription?: (jobDescription: string) => void;
}

export function RubricStep({ onConfirmed, onJobDescription }: Props) {
  const [jd, setJd] = useState("");
  const [rubric, setRubric] = useState<Rubric | null>(null);
  const [mock, setMock] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function generate() {
    setLoading(true);
    setError(null);
    setConfirmed(false);
    setRubric(null);
    onConfirmed?.(null);
    try {
      const res = await fetch("/api/rubric", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobDescription: jd }),
      });
      const data = (await res.json()) as RubricResponse;
      if (!res.ok || !data.rubric) throw new Error(data.error ?? "Request failed.");
      setRubric(data.rubric);
      setMock(Boolean(data.mock));
      onJobDescription?.(jd);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Request failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <label htmlFor="jd" className="block text-sm font-medium">
          Job description
        </label>
        <textarea
          id="jd"
          rows={10}
          value={jd}
          onChange={(e) => setJd(e.target.value)}
          placeholder="Paste the job description here"
          className="w-full rounded border border-zinc-300 bg-transparent p-3 text-sm dark:border-zinc-700"
        />
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={generate}
            disabled={loading}
            className="rounded-full bg-foreground px-5 py-2 text-background disabled:opacity-40"
          >
            {loading ? "Building rubric…" : "Build rubric"}
          </button>
          <button type="button" onClick={() => setJd(SAMPLE_JOB_DESCRIPTION)} className="text-sm underline">
            Use sample JD
          </button>
        </div>
        {error && (
          <p role="alert" className="text-sm text-red-600">
            {error}
          </p>
        )}
      </div>
      {rubric && (
        <>
          {mock && (
            <p className="rounded bg-amber-100 px-3 py-2 text-sm text-amber-900">
              Demo mode: this rubric is a canned example, not generated from your text.
            </p>
          )}
          <RubricEditor
            rubric={rubric}
            onChange={(next) => {
              setRubric(next);
              setConfirmed(false);
              onConfirmed?.(null);
            }}
            onConfirm={() => {
              setConfirmed(true);
              onConfirmed?.(rubric);
            }}
            confirmed={confirmed}
          />
        </>
      )}
    </div>
  );
}
