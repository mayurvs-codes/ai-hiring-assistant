import { Icon } from "@/components/Icons";
import { Workspace } from "@/components/Workspace";

export default function Home() {
  return (
    <>
      <header className="bg-surface">
        <div className="mx-auto flex w-full max-w-6xl items-center gap-3 px-4 py-4 sm:px-6">
          <span
            aria-hidden="true"
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-fill text-white shadow-sm"
          >
            <Icon name="sparkle" className="h-5 w-5" />
          </span>
          <p className="font-semibold tracking-tight">AI Hiring Assistant</p>
        </div>
      </header>
      <Workspace />
      <footer className="border-t border-line py-6 text-center text-sm text-muted">
        Built for the SuperKreatives Buildathon. It supports hiring decisions and does not make them.
      </footer>
    </>
  );
}
