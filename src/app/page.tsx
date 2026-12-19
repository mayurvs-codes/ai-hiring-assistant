import { Workspace } from "@/components/Workspace";

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-6 py-12">
      <h1 className="text-3xl font-semibold tracking-tight">AI Hiring Assistant</h1>
      <p className="mt-2 mb-10 text-zinc-600 dark:text-zinc-400">
        Turn a job description into a rubric you control, then rank a batch of resumes with evidence quoted
        straight from each one.
      </p>
      <Workspace />
    </main>
  );
}
