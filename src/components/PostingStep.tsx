"use client";

import { useEffect, useRef, useState } from "react";
import { postJson } from "@/lib/client/http";
import { postingToMarkdown, postingToText } from "@/lib/posting/format";
import type { Platform } from "@/lib/posting/platforms";
import type { Posting } from "@/lib/schemas";
import { Icon } from "./Icons";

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
      {label} <span className="font-normal text-muted">(one per line)</span>
      <textarea
        rows={Math.max(3, items.length + 1)}
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          onChange(fromLines(e.target.value));
        }}
        className="field field-sizing-content mt-1 font-normal"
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
      <button type="button" onClick={() => copy("Copied as text", postingToText(posting))} className="btn btn-secondary btn-sm">
        Copy as text
      </button>
      <button type="button" onClick={() => copy("Copied as Markdown", postingToMarkdown(posting))} className="btn btn-secondary btn-sm">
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
          className="field mt-1 font-normal"
        />
      </label>
      <label className="block text-sm font-medium">
        Summary
        <textarea
          rows={3}
          value={posting.summary}
          onChange={(e) => onChange({ ...posting, summary: e.target.value })}
          className="field field-sizing-content mt-1 font-normal"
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
          <li key={platform.id} className="card p-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm text-muted">{i + 1}.</span>
              <a href={platform.url} target="_blank" rel="noopener noreferrer" className="font-medium text-accent hover:underline">
                {platform.name}
              </a>
              <span className="chip bg-surface-muted">{COST_LABEL[platform.cost]}</span>
              {platform.remoteOnly && <span className="chip chip-info">Remote only</span>}
            </div>
            <p className="mt-1 text-sm">{rationale}</p>
          </li>
        ))}
      </ol>
      <p className="text-xs text-muted">Pricing models are approximate. Confirm current costs on each site.</p>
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
      <button
        type="button"
        onClick={generate}
        disabled={loading}
        className="btn btn-primary"
      >
        <Icon name="sparkle" />
        {loading ? "Writing posting…" : posting ? "Regenerate posting" : "Generate posting"}
      </button>
      {error && (
        <p role="alert" className="callout callout-bad">
          {error}
        </p>
      )}
      {posting && (
        <div className="space-y-6">
          {mock && (
            <p className="callout callout-warn">
              Demo mode: the posting is structured from your text with simple rules, not written by an AI model.
            </p>
          )}
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_21rem]">
            <PostingEditor key={version} posting={posting} onChange={setPosting} />
            <aside className="space-y-6 lg:sticky lg:top-20 lg:self-start">
              <div className="rounded-xl bg-surface-muted p-4">
                <h3 className="mb-3 font-semibold">Copy your posting</h3>
                <CopyButtons posting={posting} />
              </div>
              {recs.length > 0 && <Recommendations items={recs} />}
            </aside>
          </div>
        </div>
      )}
    </div>
  );
}
