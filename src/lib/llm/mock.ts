import { MOCK_RESPONSES } from "./mock-data";
import { mockPlatformsReply, mockPostingReply } from "./mock-posting";
import { mockScoreReply } from "./mock-score";
import type { LlmClient, LlmRequest, LlmTask } from "./types";

type MockReply = string | ((request: LlmRequest) => string);
export type MockHandlers = Partial<Record<LlmTask, MockReply>>;

const DEFAULT_HANDLERS: MockHandlers = {
  ...MOCK_RESPONSES,
  score: mockScoreReply,
  posting: mockPostingReply,
  platforms: mockPlatformsReply,
};

export function createMockClient(handlers: MockHandlers = DEFAULT_HANDLERS): LlmClient {
  return {
    async complete(request) {
      const reply = handlers[request.task];
      if (reply === undefined) {
        throw new Error(`Mock mode has no canned response for task "${request.task}".`);
      }
      return typeof reply === "function" ? reply(request) : reply;
    },
  };
}
