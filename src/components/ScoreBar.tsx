interface Props {
  value: number;
  max?: number;
  label: string;
  tone?: "good" | "warn" | "bad";
}

const TONES = {
  good: "bg-emerald-500",
  warn: "bg-amber-500",
  bad: "bg-red-500",
} as const;

export function ScoreBar({ value, max = 100, label, tone = "good" }: Props) {
  const percent = max === 0 ? 0 : Math.min(100, Math.max(0, (value / max) * 100));
  return (
    <div
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value}
      className="h-2 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800"
    >
      <div className={`h-full ${TONES[tone]}`} style={{ width: `${percent}%` }} />
    </div>
  );
}
