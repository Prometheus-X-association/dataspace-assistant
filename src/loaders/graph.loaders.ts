import {
  AIMessage,
  HumanMessage,
  RemoveMessage,
  SystemMessage,
} from "@langchain/core/messages";
import { StateGraph } from "@langchain/langgraph";
import { ModelSingletons } from "../singletons/model.singletons";
import {
  chunkMessagesTool,
  knowledgeTool,
  offersSearchAgentTool,
  searchBlueprintsTool,
  searchBuildingBlockTool,
  synthesisOffersSearchTool,
  toolNode,
  TOOLS,
  webSearchTool,
} from "./tools.loaders";
import { GraphState } from "./configuration.loaders";
import {
  ChatPromptTemplate,
  MessagesPlaceholder,
} from "@langchain/core/prompts";
import {
  agentPrompt,
  agentSearchPrompt,
  generateReportPrompt,
  generateUseCasePrompt,
  interpretSearchPrompt,
  prepareQueryPrompt,
  summarizeMessagesPrompt,
  systemPrompt,
  userPrompt,
  validateQueryPrompt,
} from "../helpers/prompt.helpers";
import { Logger } from "../libs/loggers/index.loggers.libs";
import { StoreSingletons } from "../singletons/store.singletons";
import { randomUUID } from "node:crypto";
import { RunnableLambda } from "@langchain/core/runnables";
import {
  getReportCollection,
  getReportLogsCollection,
} from "./connections/mongodb.connections.loaders";

/**
 * Default function to call the model with all the tools and with the system prompt from agent.yaml
 * @param state
 */
async function callModel(state: typeof GraphState.State) {
  try {
    const model = ModelSingletons.get().model;

    const modelWithTools = model.bindTools(TOOLS);

    const prompt = ChatPromptTemplate.fromMessages([
      ["system", await agentPrompt()],
      new MessagesPlaceholder("messages"),
    ]);

    const formattedPrompt = await prompt.formatMessages({
      messages: state.messages,
    });

    // Invoke the model that has the tools bound to it
    const result = await modelWithTools.invoke(formattedPrompt);

    const id = randomUUID();

    const newMessage = {
      id: id,
      type: "ai",
      content: result.content,
      kwargs: {},
    };

    return {
      ...state,
      messages: [...state.messages, newMessage],
    };
  } catch (error) {
    Logger.error({ message: (error as unknown as any).message });
    return { messages: error };
  }
}

/**
 * Should continue function to use with the callModel
 * @return "tools" | "__end__"
 * @param state
 */
function shouldContinue(state: typeof GraphState.State) {
  const messages = state.messages;
  const lastMessage = messages[messages.length - 1] as AIMessage;
  // If the LLM makes a tool call, then we route to the "tools" node
  if (lastMessage.tool_calls?.length) {
    return "tools";
  }
  // Otherwise, we stop (reply to the user)
  return "__end__";
}

/**
 * summarize history messages
 * @param state
 */
async function summarizeMessages(state: typeof GraphState.State) {
  try {
    const { messages } = state;
    if (messages.length > 5) {
      const model = ModelSingletons.get();
      Logger.info({ message: "🛒 Executing summarizeMessages" });
      const summaryPrompt = [
        new SystemMessage(summarizeMessagesPrompt()),
        new HumanMessage({
          content: messages
            .map((m) => `user: ${m?.content || m.content}`)
            .join("\n"),
        }),
      ];

      const summaryResponse = await model.invoke(summaryPrompt);

      const id = randomUUID();

      const summarizedMessage = new SystemMessage({
        id: id,
        content: `Conversation summary: ${summaryResponse}`,
      });

      const toRemove = messages.map(
        (m) => new RemoveMessage({ id: m?.id || "" }),
      );
      return {
        latestSummary: id,
        messages: [summarizedMessage, ...toRemove],
      };
    }
    return {
      ...state,
      ...messages,
    };
  } catch (error) {
    Logger.error({ message: (error as unknown as any).message });
    return { ...state, messages: "error", error };
  }
}

/**
 * Report agent Workflow
 * validate the user Message or ask to clarify
 */
const validateQuery = new RunnableLambda({
  func: async (state: any) => {
    try {
      Logger.info({ message: "🔎 Executing validateQuery" });

      const model = ModelSingletons.get();

      const response = await model.invoke(validateQueryPrompt(state));

      const parsed = JSON.parse(response);

      Logger.log({
        message: `⤷ User input is valid: ${parsed.is_valid}`,
      });
      if (!parsed.is_valid) {
        Logger.log({ message: `⤷ suggestion: ${parsed.suggestion}` });
      }

      return {
        ...state,
        type: "report",
        ...parsed,
      };
    } catch (error) {
      Logger.error({ message: (error as unknown as any).message });
      return { ...state, parsed: "error", error };
    }
  },
});

/**
 * Report agent workflow
 * Use the LLM to prepare the message of the user to perform a web search
 * @description use state.userMessage and output state.query
 * @param state
 */
async function prepareQuery(state: typeof GraphState.State) {
  try {
    Logger.info({ message: "1 - ❓ Executing prepareQuery" });
    const model = ModelSingletons.get().model;
    const prompt = [
      new SystemMessage(await prepareQueryPrompt()),
      new HumanMessage(state.userMessage),
    ];
    const query = await model.invoke(prompt);
    Logger.info({ message: `⤷ Search query: ${query.content}` });
    return { ...state, query: String(query.content) };
  } catch (error) {
    Logger.error({ message: (error as unknown as any).message });
    return { ...state, query: "error", error };
  }
}

/**
 * Report agent workflow
 * Use webSearchTool to perform a web search
 * @description use state.query and output state.webResults
 * @param state
 */
async function webSearch(state: typeof GraphState.State) {
  try {
    Logger.info({ message: "2 - 🌐 Executing webSearch" });
    const results = await webSearchTool.invoke({ query: state.query });
    Logger.log({
      message: `⤷ Web Search results: ${JSON.stringify(results, null, 2)}`,
    });
    return { ...state, webResults: results };
  } catch (error) {
    Logger.error({ message: (error as unknown as any).message });
    return { ...state, webResults: "error", error };
  }
}

/**
 * Report agent workflow
 * use LLM to interpret the web search results
 * @description use state.webResults and output state.interpretation
 * @param state
 */
async function interpretSearch(state: typeof GraphState.State) {
  try {
    Logger.info({ message: "3 - 🤔 Executing interpretSearch" });
    const model = ModelSingletons.get();
    const prompt = [
      new SystemMessage(await interpretSearchPrompt()),
      new HumanMessage(JSON.stringify(state.webResults)),
    ];
    const interpretation = await model.invoke(prompt);
    Logger.log({
      message: `⤷ Interpretation result: ${JSON.stringify(interpretation, null, 2)}`,
    });
    return { ...state, interpretation: String(interpretation) };
  } catch (error) {
    Logger.error({ message: (error as unknown as any).message });
    return { ...state, interpretation: "error", error };
  }
}

/**
 * use searchBlueprintsTool
 * @description use state.interpretation and output state.blueprints
 * @param state
 */
async function blueprints(state: typeof GraphState.State) {
  try {
    Logger.info({ message: "🗺️ Executing blueprints" });
    const blueprints = await searchBlueprintsTool.invoke(state.interpretation);
    return { ...state, blueprints: String(blueprints) };
  } catch (error) {
    Logger.error({ message: (error as unknown as any).message });
    return { ...state, blueprints: "error", error };
  }
}

/**
 * use synthesisOffersSearchTool
 * @description use state.useCase and output state.chatbotResults
 * @param state
 */
async function offerSearch(state: typeof GraphState.State) {
  try {
    Logger.info({ message: "🎁 Executing offerSearch" });
    const chatbotResults = await synthesisOffersSearchTool.invoke(
      state.useCase,
    );
    return { ...state, chatbotResults };
  } catch (error) {
    Logger.error({ message: (error as unknown as any).message });
    return { ...state, chatbotResults: "error", error: error };
  }
}

/**
 * Report agent workflow
 * use offersSearchAgentTool
 * @description use state.useCase and output state.chatbotResults
 * @param state
 */
async function chatbotSearch(state: typeof GraphState.State) {
  try {
    Logger.info({ message: "7 - 🤖 Asking synthesis agent" });

    const model = ModelSingletons.get();

    const prompt = [
      new SystemMessage(await agentSearchPrompt()),
      new HumanMessage(JSON.stringify(state.useCase)),
    ];
    const interpretation = await model.invoke(prompt);
    Logger.log({
      message: `⤷ Use case interpretation result before synthesis: ${JSON.stringify(interpretation, null, 2)}`,
    });

    const chatbotResults = await offersSearchAgentTool.invoke(interpretation);

    Logger.log({
      message: `⤷ Synthesis offer results: ${JSON.stringify(chatbotResults, null, 2)}`,
    });

    return { ...state, chatbotResults };
  } catch (error) {
    Logger.error({ message: (error as unknown as any).message });
    return { ...state, chatbotResults: "error", error: error };
  }
}

/**
 * Report agent workflow
 * use building_block_vector
 * @description use
 * @param state
 */
async function buildingBlocks(state: typeof GraphState.State) {
  try {
    Logger.info({ message: "5 - 🧱 Executing buildingBlocks" });
    const buildingBlocks = await searchBuildingBlockTool.invoke(
      state.interpretation,
    );
    Logger.log({
      message: `⤷ Building blocks retrieved: ${JSON.stringify(buildingBlocks.map((element: any) => element.pageContent))}`,
    });
    return { ...state, buildingBlocks };
  } catch (error) {
    Logger.error({ message: (error as unknown as any).message });
    return { ...state, buildingBlocks: "error", error };
  }
}

/**
 * Report agent workflow
 * use knowledge_vector
 * @description use
 * @param state
 */
async function knowledge(state: typeof GraphState.State) {
  try {
    Logger.info({ message: "4 - 💡 Executing knowledge" });
    const knowledge = await knowledgeTool.invoke(state.interpretation);
    Logger.log({
      message: `⤷ Knowledge base retrieved: ${JSON.stringify(knowledge.map((element: any) => element.pageContent))}`,
    });
    return { ...state, knowledge };
  } catch (error) {
    Logger.error({ message: (error as unknown as any).message });
    return { ...state, knowledge: "error", error };
  }
}

/**
 * Report agent workflow
 * use LLM
 * @description use all state to create a context and perform the systemPrompt and userPrompt to the LLM and generate a complete report
 * @param state
 */
async function generateReport(state: typeof GraphState.State) {
  try {
    Logger.info({ message: "8 - 📝 Executing generateReport" });
    const model = ModelSingletons.get();

    const contextTexts = `userMessage: ${state.userMessage},
            query: ${state.query},
            interpretation: ${state.interpretation},
            useCase: ${state.useCase},
            knowledge: ${state.knowledge},
            buildingBlocks: ${state.buildingBlocks},
            chatbotResults: ${state.chatbotResults}`;

    const prompt = [
      new SystemMessage(await generateReportPrompt(state.system)),
      new HumanMessage(userPrompt(contextTexts, state.userMessage, state.user)),
    ];
    const report = await model.invoke(prompt);
    const reportId = randomUUID();

    const newMessage = {
      type: "ai",
      content: report,
      kwargs: { reportId },
    };

    return {
      ...state,
      messages: [...state.messages, newMessage],
      reportId,
      report,
    };
  } catch (error) {
    Logger.error({ message: (error as unknown as any).message });
    return {
      ...state,
      messages: "error",
      reportId: "error",
      report: "error",
      error,
    };
  }
}

/**
 * Report agent workflow
 * use store to store chunk of report
 * @param state
 * @param threadId
 */
export async function storeReport(
  state: typeof GraphState.State,
  threadId?: string,
) {
  try {
    const collection = await getReportCollection();
    const logs = await getReportLogsCollection();
    const reportExists = await collection.find({ threadId }).toArray();

    if (reportExists.length === 0) {
      Logger.info({ message: "🛒 Executing storeReport" });
      const store = StoreSingletons.get();
      const chunks = await chunkMessagesTool.invoke({
        text: state.report,
        chunkSize: 1000,
        chunkOverlap: 100,
      });

      await store.storeReport(
        state.reportId,
        chunks.map((c) => c),
        threadId,
      );

      await logs.insertOne({
        threadId,
        timestamp: new Date(),
        userMessage: state.userMessage,
        query: state.query,
        webResults: state.webResults,
        interpretation: state.interpretation,
        useCase: state.useCase,
        chatbotResults: state.chatbotResults,
        reportId: state.reportId,
      });
    }

    return { ...state };
  } catch (error) {
    Logger.error({ message: (error as unknown as any).message });
    return { ...state, error };
  }
}

/**
 * Report agent Workflow
 *
 */
const askForClarification = new RunnableLambda({
  func: async (state: any) => {
    try {
      Logger.info({ message: "🔎 Executing askForClarification" });
      return state;
    } catch (error) {
      Logger.error({ message: (error as unknown as any).message });
      return { ...state, error };
    }
  },
});

/**
 * Report agent Workflow
 * Generate a use case
 */
const generateUseCase = new RunnableLambda({
  func: async (state: any) => {
    try {
      Logger.info({ message: "6 - ➡️ Executing generateUseCase" });

      const model = ModelSingletons.get();

      const useCase = await model.invoke([
        new SystemMessage(await generateUseCasePrompt(state)),
        state.interpretation,
      ]);

      Logger.log({
        message: `⤷ Generate use cases: ${JSON.stringify(useCase, null, 2)}`,
      });

      return {
        ...state,
        useCase,
      };
    } catch (error) {
      Logger.error({ message: (error as unknown as any).message });
      return { ...state, useCase: "error", error };
    }
  },
});

/**
 * LangGraph workflow
 * By default callModel, shouldContinue and the tools are used
 * if the query param type is set to report the report worflow will be used
 * @param type string
 * @param threadId
 */
export const agentWorkflow = async (type?: string, threadId?: string) => {
  const workflow = new StateGraph(GraphState);

  if (threadId) {
    const collection = await getReportCollection();
    const reportExists = await collection.find({ threadId }).toArray();
    if (reportExists.length > 0) {
      type = "agent";
    }
  }

  if (type && type === "report" && threadId) {
    Logger.info({ message: "📝 Report agent workflow" });
    workflow
      //TODO continional
      // .addNode("SummarizeMessages", summarizeMessages)
      .addNode("LLM_prepare_query", prepareQuery)
      .addNode("WebSearch", webSearch)
      .addNode("LLM_interpret_search", interpretSearch)
      .addNode("Knowledge", knowledge)
      .addNode("BBSearch", buildingBlocks)
      .addNode("LLM_generate_use_case", generateUseCase)
      .addNode("LLM_chatbot_search", chatbotSearch)
      .addNode("LLM_generate_report", generateReport)
      .addEdge("__start__", "LLM_prepare_query")
      .addEdge("LLM_prepare_query", "WebSearch")
      .addEdge("WebSearch", "LLM_interpret_search")
      .addEdge("LLM_interpret_search", "Knowledge")
      .addEdge("Knowledge", "BBSearch")
      .addEdge("BBSearch", "LLM_generate_use_case")
      .addEdge("LLM_generate_use_case", "LLM_chatbot_search")
      .addEdge("LLM_chatbot_search", "LLM_generate_report")
      .addEdge("LLM_generate_report", "__end__");
  } else {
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
  }

  return workflow;
};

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
    // .addEdge("SummarizeMessages", "LLM_validate_query")
    // .addConditionalEdges(
    //     "LLM_validate_query",
    //     async (state) => (state.is_valid ? "ok" : "clarify"),
    //     {
    //       ok: "LLM_prepare_query",
    //       clarify: "AskForClarification",
    //     }
    // )
    .addEdge("LLM_prepare_query", "WebSearch")
    .addEdge("WebSearch", "LLM_interpret_search")
    .addEdge("LLM_interpret_search", "Knowledge")
    .addEdge("Knowledge", "BBSearch")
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
    .addNode("agent", callModel)
    .addNode("tools", toolNode)
    .addEdge("__start__", "agent")
    // .addEdge("__start__", "SummarizeMessages")
    // .addEdge("SummarizeMessages", "agent")
    .addConditionalEdges("agent", shouldContinue)
    .addEdge("tools", "agent");

  return workflow;
};
