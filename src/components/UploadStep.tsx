"use client";

import { useEffect, useRef, useState } from "react";
import { AnalysisError, runAnalysis, type AnalysisResult } from "@/lib/client/analyze";
import { addFiles, MAX_FILES } from "@/lib/client/files";
import { loadSampleResumes } from "@/lib/client/samples";
import type { Rubric } from "@/lib/schemas";

interface Props {
  rubric: Rubric;
  files: File[];
  onFilesChange: (files: File[]) => void;
  onResult: (result: AnalysisResult) => void;
}

interface Progress {
  done: number;
  total: number;
}

export function UploadStep({ rubric, files, onFilesChange, onResult }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [blind, setBlind] = useState(false);
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState<Progress | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notices, setNotices] = useState<string[]>([]);
  const [dragging, setDragging] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  // Leaving this step (e.g. the rubric was edited) cancels any analysis still running.
  useEffect(() => () => abortRef.current?.abort(), []);

  // Always merge into the latest list, even if files changed while samples were loading.
  const latestFiles = useRef(files);
  useEffect(() => {
    latestFiles.current = files;
  }, [files]);

  function add(incoming: File[]) {
    const merged = addFiles(latestFiles.current, incoming);
    latestFiles.current = merged.files;
    onFilesChange(merged.files);
    setNotices(merged.notices);
    setError(null);
  }

  async function useSamples() {
    try {
      setError(null);
      add(await loadSampleResumes());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load the sample resumes.");
    }
  }

  async function analyze() {
    setRunning(true);
    setError(null);
    setProgress(null);
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      const result = await runAnalysis({ files, rubric, blind, onProgress: setProgress, signal: controller.signal });
      if (!controller.signal.aborted) onResult(result);
    } catch (e) {
      if (controller.signal.aborted) return;
      setError(e instanceof AnalysisError ? e.message : "Something went wrong. Please try again.");
    } finally {
      if (!controller.signal.aborted) setRunning(false);
    }
  }

  return (
    <div className="space-y-4">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          add([...e.dataTransfer.files]);
        }}
        className={`rounded-lg border-2 border-dashed p-6 text-center ${
          dragging ? "border-foreground bg-zinc-100 dark:bg-zinc-900" : "border-zinc-300 dark:border-zinc-700"
        }`}
      >
        <p className="text-sm">Drop PDF or DOCX resumes here, or</p>
        <div className="mt-3 flex flex-wrap justify-center gap-4">
          <button type="button" onClick={() => inputRef.current?.click()} className="rounded-full border px-4 py-1.5 text-sm">
            Choose files
          </button>
          <button type="button" onClick={useSamples} disabled={running} className="text-sm underline">
            Use sample resumes
          </button>
        </div>
        <input
          ref={inputRef}
          type="file"
          multiple
          accept=".pdf,.docx"
          className="hidden"
          aria-label="Resume files"
          onChange={(e) => {
            add([...(e.target.files ?? [])]);
            e.target.value = "";
          }}
        />
        <p className="mt-2 text-xs text-zinc-500">Up to {MAX_FILES} files per batch.</p>
      </div>

      {notices.length > 0 && (
        <ul className="text-sm text-amber-700" role="status">
          {notices.map((n) => (
            <li key={n}>{n}</li>
          ))}
        </ul>
      )}

      {files.length > 0 && (
        <div className="space-y-2">
          <p className="text-sm font-medium">{files.length} resume{files.length === 1 ? "" : "s"} ready</p>
          <ul className="max-h-40 space-y-1 overflow-y-auto text-sm">
            {files.map((f) => (
              <li key={`${f.name}:${f.size}`} className="flex items-center justify-between gap-3">
                <span className="truncate">{f.name}</span>
                <button
                  type="button"
                  disabled={running}
                  onClick={() => onFilesChange(files.filter((x) => x !== f))}
                  className="text-xs text-red-600 disabled:opacity-40"
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <label className="flex items-start gap-2 text-sm">
        <input type="checkbox" checked={blind} disabled={running} onChange={(e) => setBlind(e.target.checked)} className="mt-1" />
        <span>
          <strong>Blind mode</strong>: hide names, contact details and demographic lines from the scorer.
        </span>
      </label>

      <button
        type="button"
        onClick={analyze}
        disabled={running || files.length === 0}
        className="rounded-full bg-foreground px-5 py-2 text-background disabled:opacity-40"
      >
        {running ? "Analysing…" : "Analyse resumes"}
      </button>

      {running && (
        <div role="status" className="space-y-1 text-sm">
          <p>
            {progress ? `Scored ${progress.done} of ${progress.total} resumes` : "Uploading and reading resumes…"}
          </p>
          <div
            role="progressbar"
            aria-label="Analysis progress"
            aria-valuemin={0}
            aria-valuemax={progress?.total ?? 100}
            aria-valuenow={progress?.done ?? 0}
            className="h-2 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800"
          >
            <div
              className="h-full bg-emerald-500 transition-all"
              style={{ width: progress ? `${(progress.done / Math.max(1, progress.total)) * 100}%` : "5%" }}
            />
          </div>
        </div>
      )}

      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
