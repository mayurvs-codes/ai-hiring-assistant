"use client";

import { useEffect, useRef, useState } from "react";
import { postJson } from "@/lib/client/http";
import { postingToMarkdown, postingToText } from "@/lib/posting/format";
import type { Platform } from "@/lib/posting/platforms";
import type { Posting } from "@/lib/schemas";

interface Recommendation {
  platform: Platform;
  rationale: string;
}

interface PostingResponse {
  posting?: Posting;
  recommendations?: Recommendation[];
  mock?: boolean;
  error?: string;
}

const toLines = (items: readonly string[]) => items.join("\n");
const fromLines = (text: string) =>
  text
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

const COST_LABEL = { free: "Free", freemium: "Free + paid options", paid: "Paid" } as const;

function ListField({ label, items, onChange }: { label: string; items: string[]; onChange: (items: string[]) => void }) {
  // Keep the raw text locally so typing a trailing newline is not swallowed.
  const [text, setText] = useState(toLines(items));
  return (
    <label className="block text-sm font-medium">
      {label} <span className="font-normal text-zinc-500">(one per line)</span>
      <textarea
        rows={Math.max(3, items.length + 1)}
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          onChange(fromLines(e.target.value));
        }}
        className="mt-1 w-full rounded border border-zinc-300 bg-transparent p-2 text-sm font-normal dark:border-zinc-700"
      />
    </label>
  );
}

/** Fallback for browsers or contexts where the async Clipboard API is unavailable or blocked. */
function legacyCopy(text: string): boolean {
  const el = document.createElement("textarea");
  el.value = text;
  el.setAttribute("readonly", "");
  el.style.position = "fixed";
  el.style.opacity = "0";
  document.body.appendChild(el);
  el.select();
  try {
    return document.execCommand("copy");
  } catch {
    return false;
  } finally {
    document.body.removeChild(el);
  }
}

async function writeClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return legacyCopy(text);
  }
}

function CopyButtons({ posting }: { posting: Posting }) {
  const [copied, setCopied] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  async function copy(label: string, text: string) {
    const ok = await writeClipboard(text);
    setCopied(ok ? label : "Copy failed, select the text manually");
    if (timer.current) clearTimeout(timer.current);
    if (ok) timer.current = setTimeout(() => setCopied(null), 2000);
  }
  return (
    <div className="flex flex-wrap items-center gap-3">
      <button type="button" onClick={() => copy("Copied as text", postingToText(posting))} className="rounded-full border px-4 py-1.5 text-sm">
        Copy as text
      </button>
      <button type="button" onClick={() => copy("Copied as Markdown", postingToMarkdown(posting))} className="rounded-full border px-4 py-1.5 text-sm">
        Copy as Markdown
      </button>
      {copied && (
        <span role="status" className="text-sm text-emerald-600">
          {copied}
        </span>
      )}
    </div>
  );
}

function PostingEditor({ posting, onChange }: { posting: Posting; onChange: (p: Posting) => void }) {
  return (
    <div className="space-y-4">
      <label className="block text-sm font-medium">
        Job title
        <input
          value={posting.title}
          onChange={(e) => onChange({ ...posting, title: e.target.value })}
          className="mt-1 w-full rounded border border-zinc-300 bg-transparent px-2 py-1 font-normal dark:border-zinc-700"
        />
      </label>
      <label className="block text-sm font-medium">
        Summary
        <textarea
          rows={3}
          value={posting.summary}
          onChange={(e) => onChange({ ...posting, summary: e.target.value })}
          className="mt-1 w-full rounded border border-zinc-300 bg-transparent p-2 text-sm font-normal dark:border-zinc-700"
        />
      </label>
      <ListField label="Responsibilities" items={posting.responsibilities} onChange={(responsibilities) => onChange({ ...posting, responsibilities })} />
      <ListField label="Requirements" items={posting.requirements} onChange={(requirements) => onChange({ ...posting, requirements })} />
      <ListField label="Nice to have" items={posting.niceToHave} onChange={(niceToHave) => onChange({ ...posting, niceToHave })} />
      <ListField label="Benefits" items={posting.benefits} onChange={(benefits) => onChange({ ...posting, benefits })} />
    </div>
  );
}

function Recommendations({ items }: { items: Recommendation[] }) {
  return (
    <div className="space-y-3">
      <h3 className="font-semibold">Where to publish</h3>
      <ol className="space-y-3">
        {items.map(({ platform, rationale }, i) => (
          <li key={platform.id} className="rounded-lg border border-zinc-200 p-3 dark:border-zinc-800">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm text-zinc-500">{i + 1}.</span>
              <a href={platform.url} target="_blank" rel="noopener noreferrer" className="font-medium underline">
                {platform.name}
              </a>
              <span className="rounded bg-zinc-100 px-2 py-0.5 text-xs dark:bg-zinc-800">{COST_LABEL[platform.cost]}</span>
              {platform.remoteOnly && <span className="rounded bg-blue-100 px-2 py-0.5 text-xs text-blue-800">Remote only</span>}
            </div>
            <p className="mt-1 text-sm">{rationale}</p>
          </li>
        ))}
      </ol>
      <p className="text-xs text-zinc-500">Pricing models are approximate. Confirm current costs on each site.</p>
    </div>
  );
}

export function PostingStep({ jobDescription }: { jobDescription: string }) {
  const [posting, setPosting] = useState<Posting | null>(null);
  const [recs, setRecs] = useState<Recommendation[]>([]);
  const [mock, setMock] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Changing this key remounts the editor so its local list text resets after a regenerate.
  const [version, setVersion] = useState(0);

  async function generate() {
    setLoading(true);
    setError(null);
    try {
      const data = await postJson<PostingResponse>("/api/posting", { jobDescription });
      if (!data.posting) throw new Error("Something went wrong. Please try again.");
      setPosting(data.posting);
      setRecs(data.recommendations ?? []);
      setMock(Boolean(data.mock));
      setVersion((v) => v + 1);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Request failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <p className="text-sm text-zinc-600 dark:text-zinc-400">
        Turn the same job description into a ready-to-publish posting and see which boards suit it.
      </p>
      <button
        type="button"
        onClick={generate}
        disabled={loading}
        className="rounded-full bg-foreground px-5 py-2 text-background disabled:opacity-40"
      >
        {loading ? "Writing posting…" : posting ? "Regenerate posting" : "Generate posting"}
      </button>
      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}
      {posting && (
        <div className="space-y-6">
          {mock && (
            <p className="rounded bg-amber-100 px-3 py-2 text-sm text-amber-900">
              Demo mode: the posting is structured from your text with simple rules, not written by an AI model.
            </p>
          )}
          <PostingEditor key={version} posting={posting} onChange={setPosting} />
          <CopyButtons posting={posting} />
          {recs.length > 0 && <Recommendations items={recs} />}
        </div>
      )}
    </div>
  );
}
