import { Logger } from "../libs/loggers/index.loggers.libs";
import { StateGraph } from "@langchain/langgraph";
import { GraphState } from "./configuration.loaders";
import { toolNode } from "./tools.loaders";
import {
  buildingBlocks,
  callModel,
  chatbotSearch,
  generateReport,
  generateUseCase,
  interpretSearch,
  knowledge,
  offerSearch,
  prepareQuery,
  shouldContinue,
  visionstrustProductSheet,
  webSearch,
} from "./graph.loaders";

/**
 * Report agent Workflow
 */
export const reportAgentWorkflow = async () => {
  Logger.info({ message: "📝 Report agent workflow" });
  const workflow = new StateGraph(GraphState);

  workflow
    .addNode("DecideFlow", async (state) => {
      if (state.report) return { path: "defaultFlow" };
      return { path: "reportFlow" };
    })
    .addNode("agent", callModel)
    .addNode("tools", toolNode)
    // .addNode("SummarizeMessages", summarizeMessages)
    .addNode("LLM_prepare_query", prepareQuery)
    .addNode("WebSearch", webSearch)
    .addNode("LLM_interpret_search", interpretSearch)
    .addNode("Knowledge", knowledge)
    .addNode("ProductSheet", visionstrustProductSheet)
    .addNode("BBSearch", buildingBlocks)
    .addNode("LLM_generate_use_case", generateUseCase)
    .addNode("LLM_chatbot_search", chatbotSearch)
    .addNode("LLM_generate_report", generateReport)
    .addEdge("__start__", "DecideFlow")
    .addConditionalEdges(
      "DecideFlow",
      async (state) => {
        return state.path;
      },
      {
        reportFlow: "LLM_prepare_query",
        defaultFlow: "agent",
      },
    )
    .addEdge("LLM_prepare_query", "WebSearch")
    .addEdge("WebSearch", "LLM_interpret_search")
    .addEdge("LLM_interpret_search", "Knowledge")
    .addEdge("Knowledge", "ProductSheet")
    .addEdge("ProductSheet", "BBSearch")
    .addEdge("BBSearch", "LLM_generate_use_case")
    .addEdge("LLM_generate_use_case", "LLM_chatbot_search")
    .addEdge("LLM_chatbot_search", "LLM_generate_report")
    .addEdge("LLM_generate_report", "__end__")
    .addConditionalEdges("agent", shouldContinue)
    .addEdge("tools", "agent");

  return workflow;
};

/**
 * Default agent Workflow
 */
export const defaultAgentWorkflow = async () => {
  const workflow = new StateGraph(GraphState);
  Logger.info({ message: "Default agent workflow" });
  workflow
    // .addNode("SummarizeMessages", summarizeMessages)
    .addNode("agent", callModel)
    .addNode("tools", toolNode)
    .addEdge("__start__", "agent")
    // .addEdge("__start__", "SummarizeMessages")
    // .addEdge("SummarizeMessages", "agent")
    .addConditionalEdges("agent", shouldContinue)
    .addEdge("tools", "agent");

  return workflow;
};

/**
 * Synthesis matching agent Workflow
 */
export const synthesisMatchingAgentWorkflow = async () => {
  Logger.info({ message: "Synthesis matching workflow" });
  const workflow = new StateGraph(GraphState);
  workflow
    // .addNode("SummarizeMessages", summarizeMessages)
    .addNode("tools", toolNode)
    .addNode("offer", offerSearch)
    .addEdge("__start__", "offer")
    // .addEdge("__start__", "SummarizeMessages")
    // .addEdge("SummarizeMessages", "agent")
    .addConditionalEdges("offer", shouldContinue)
    .addEdge("tools", "offer");

  return workflow;
};
