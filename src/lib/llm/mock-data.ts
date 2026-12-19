import type { LlmTask } from "./types";

/** Canned model replies used when no API key is configured, so the demo always runs. */
export const MOCK_RESPONSES: Partial<Record<LlmTask, string>> = {
  rubric: JSON.stringify({
    roleTitle: "AI-First Software Engineer",
    criteria: [
      {
        name: "LLM API integration",
        description:
          "Hands-on experience integrating LLM APIs: prompting, structured output, error handling.",
        weight: 9,
        mustHave: true,
      },
      {
        name: "Production web development",
        description: "2+ years building production web apps in TypeScript/JavaScript or Python.",
        weight: 8,
        mustHave: true,
      },
      {
        name: "Full-stack shipping",
        description: "Has shipped frontend, backend and deployment end to end.",
        weight: 7,
        mustHave: false,
      },
      {
        name: "Client communication",
        description: "Strong written communication; has worked with non-technical clients.",
        weight: 5,
        mustHave: false,
      },
      {
        name: "Automation and document parsing",
        description: "Experience with automation, data pipelines or document parsing.",
        weight: 4,
        mustHave: false,
      },
      {
        name: "Domain background",
        description: "Marketing, fintech or mortgage technology experience.",
        weight: 3,
        mustHave: false,
      },
      {
        name: "Initiative and projects",
        description: "Open-source or personal projects that show initiative.",
        weight: 3,
        mustHave: false,
      },
    ],
  }),
};
