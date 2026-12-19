"use client";

import { useEffect, useRef, useState } from "react";
import { AnalysisError, runAnalysis, type AnalysisResult } from "@/lib/client/analyze";
import { addFiles, MAX_FILES } from "@/lib/client/files";
import { loadSampleResumes } from "@/lib/client/samples";
import type { Rubric } from "@/lib/schemas";
import { Icon } from "./Icons";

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
        className={`rounded-2xl border-2 border-dashed p-8 text-center transition ${
          dragging ? "border-accent bg-accent-soft" : "border-line bg-surface-muted"
        }`}
      >
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-accent-soft text-accent">
          <Icon name="upload" className="h-6 w-6" />
        </span>
        <p className="mt-2 text-sm font-medium">Drop PDF or DOCX resumes here, or</p>
        <div className="mt-3 flex flex-wrap justify-center gap-4">
          <button type="button" onClick={() => inputRef.current?.click()} className="btn btn-secondary btn-sm">
            Choose files
          </button>
          <button type="button" onClick={useSamples} disabled={running} className="btn-link">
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
        <p className="mt-2 text-xs text-muted">Up to {MAX_FILES} files per batch.</p>
      </div>

      {notices.length > 0 && (
        <ul className="callout callout-warn space-y-0.5" role="status">
          {notices.map((n) => (
            <li key={n}>{n}</li>
          ))}
        </ul>
      )}

      {files.length > 0 && (
        <div className="overflow-hidden rounded-xl border border-line">
          <p className="border-b border-line bg-surface-muted px-4 py-2.5 text-sm font-medium">
            {files.length} resume{files.length === 1 ? "" : "s"} ready
          </p>
          <ul className="max-h-72 divide-y divide-line overflow-y-auto text-sm">
            {files.map((f) => (
              <li key={`${f.name}:${f.size}`} className="flex items-center gap-3 px-4 py-2">
                <span className="w-12 shrink-0 rounded-md bg-accent-soft py-0.5 text-center text-[10px] font-semibold uppercase tracking-wide text-accent-strong">
                  {f.name.split(".").pop()}
                </span>
                <span className="min-w-0 flex-1 truncate">{f.name}</span>
                <button
                  type="button"
                  disabled={running}
                  onClick={() => onFilesChange(files.filter((x) => x !== f))}
                  aria-label={`Remove ${f.name}`}
                  className="btn-icon btn-icon-danger h-8 w-8"
                >
                  <Icon name="trash" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <label
        className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 text-sm transition ${
          blind ? "border-accent bg-accent-soft" : "border-line hover:bg-surface-muted"
        }`}
      >
        <input type="checkbox" checked={blind} disabled={running} onChange={(e) => setBlind(e.target.checked)} className="mt-0.5" />
        <span>
          <strong className="font-semibold">Blind mode</strong>
          <span className="mt-0.5 block text-muted">Hide names, contact details and demographic lines from the scorer.</span>
        </span>
      </label>

      <div className="flex flex-wrap items-center justify-end gap-3 border-t border-line pt-5">
        {files.length === 0 && <p className="mr-auto text-sm text-muted">Add at least one resume to continue.</p>}
        <button
          type="button"
          onClick={analyze}
          disabled={running || files.length === 0}
          className="btn btn-primary"
        >
          {running ? "Analysing…" : "Analyse resumes"}
          {!running && <Icon name="arrowRight" />}
        </button>
      </div>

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
            className="h-2 overflow-hidden rounded-full bg-surface-muted"
          >
            <div
              className="h-full bg-emerald-500 transition-all"
              style={{ width: progress ? `${(progress.done / Math.max(1, progress.total)) * 100}%` : "5%" }}
            />
          </div>
        </div>
      )}

      {error && (
        <p role="alert" className="callout callout-bad">
          {error}
        </p>
      )}
    </div>
  );
}
