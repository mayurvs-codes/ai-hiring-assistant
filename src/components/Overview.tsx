import { Icon, type IconName } from "./Icons";

interface Step {
  title: string;
  text: string;
  done: boolean;
}

interface Props {
  steps: readonly Step[];
  onStart: () => void;
}

const PILLARS: readonly { icon: IconName; title: string; text: string }[] = [
  { icon: "search", title: "Evidence, not vibes", text: "Every score is backed by a quote the code confirms is really in the resume." },
  { icon: "sliders", title: "You set the bar", text: "Edit the rubric, mark must-haves, and override any rating. The ranking updates instantly." },
  { icon: "eyeOff", title: "Fairer by design", text: "Blind mode hides names and contact details from the scorer and from you." },
];

/** Landing tab: what the tool does, how it works, and a way in. */
export function Overview({ steps, onStart }: Props) {
  return (
    <div className="space-y-8">
      <div className="relative overflow-hidden rounded-3xl border border-line bg-surface px-6 py-14 sm:px-12 sm:py-20">
        <div aria-hidden="true" className="blob pointer-events-none absolute -right-16 -top-20 h-72 w-72 rounded-full bg-teal-400/25 blur-3xl" />
        <div
          aria-hidden="true"
          className="blob pointer-events-none absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-emerald-400/20 blur-3xl [animation-delay:-4s]"
        />
        <div className="relative">
          <span className="chip chip-info">AI hiring assistant</span>
          <h1 className="mt-5 max-w-3xl text-balance text-4xl font-semibold leading-[1.1] tracking-tight sm:text-6xl">
            Find the right people{" "}
            <span className="bg-gradient-to-r from-teal-500 to-emerald-500 bg-clip-text text-transparent">
              and see exactly why
            </span>
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-muted">
            Turn a job description into a rubric you control, rank a batch of resumes with evidence quoted straight
            from each one, then publish the job where it will reach the right candidates.
          </p>
          <button type="button" onClick={onStart} className="btn btn-primary mt-9 px-7 py-3 text-base">
            Get started
            <Icon name="arrowRight" className="h-5 w-5" />
          </button>
        </div>
      </div>

      <ul className="stagger grid gap-4 md:grid-cols-3">
        {PILLARS.map((p) => (
          <li key={p.title} className="card lift p-6">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent-soft text-accent">
              <Icon name={p.icon} className="h-5 w-5" />
            </span>
            <h2 className="mt-4 font-semibold">{p.title}</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-muted">{p.text}</p>
          </li>
        ))}
      </ul>

      <section aria-labelledby="how-it-works">
        <h2 id="how-it-works" className="mb-4 text-lg font-semibold tracking-tight">
          How it works
        </h2>
        <ol className="stagger grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((step, i) => (
            <li key={step.title} className="card p-5">
              <span
                aria-hidden="true"
                className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-semibold transition-colors ${
                  step.done ? "bg-fill text-white" : "bg-surface-muted text-muted"
                }`}
              >
                {step.done ? <Icon name="check" className="h-4 w-4" /> : i + 1}
              </span>
              <p className="mt-3 font-medium">
                {step.title}
                {step.done && <span className="sr-only"> (done)</span>}
              </p>
              <p className="mt-1 text-sm leading-relaxed text-muted">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
