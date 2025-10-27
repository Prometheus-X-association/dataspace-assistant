import { Annotation } from "@langchain/langgraph";

/**
 * Common configuration for the agent
 */
export const GraphState = Annotation.Root({
  messages: Annotation<any[]>({
    reducer: (existing = [], incoming) => {
      // allow RemoveMessage
      const removeIds = incoming
        .filter((m) => m?.constructor?.name === "RemoveMessage")
        .map((m) => m.id);

      let newState = existing.filter((m) => !removeIds.includes(m.id));

      const newMessages = incoming.filter(
        (m) => m?.constructor?.name !== "RemoveMessage",
      );

      // don't allow duplicate
      const existingIds = new Set(newState.map((m) => m.id));
      const filtered = newMessages.filter((m) => !existingIds.has(m.id));

      return newState.concat(filtered);
    },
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
  is_valid: Annotation<boolean>,
  suggestion: Annotation<string>,
  latestSummary: Annotation<string>,
  buildingBlocks: Annotation<unknown>,
  knowledge: Annotation<unknown>,
  error: Annotation<unknown>,
  storedReport: Annotation<boolean>,
  type: Annotation<string>,
  path: Annotation<string>,
  productSheet: Annotation<unknown>,
  synthesisQuery: Annotation<string>,
  synthesisResults: Annotation<unknown>,
  synthesisInterpretation: Annotation<string>,
});
