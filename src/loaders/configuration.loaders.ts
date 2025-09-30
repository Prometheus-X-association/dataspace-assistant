import { Annotation } from "@langchain/langgraph";
import { BaseMessage } from "@langchain/core/messages";

/**
 * Common configuration for the agent
 */
export const GraphState = Annotation.Root({
  messages: Annotation<BaseMessage[]>({
    reducer: (x, y) => x.concat(y),
  }),
  system: Annotation<number>,
  user: Annotation<number>,
  userMessage: Annotation<string>,
  query: Annotation<string>,
  webResults: Annotation<unknown>,
  interpretation: Annotation<string>,
  useCase: Annotation<unknown>,
  chatbotResults: Annotation<unknown>,
  report: Annotation<string>,
  reportId: Annotation<string>,
  blueprints: Annotation<string>,
});
