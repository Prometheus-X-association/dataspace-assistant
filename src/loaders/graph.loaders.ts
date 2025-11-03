import {
  AIMessage,
  HumanMessage,
  RemoveMessage,
  SystemMessage,
} from "@langchain/core/messages";
import { ModelSingletons } from "../singletons/model.singletons";
import {
  chunkMessagesTool,
  knowledgeTool,
  offersSearchAgentTool,
  searchBlueprintsTool,
  searchBuildingBlockTool,
  synthesisOffersSearchTool,
  TOOLS,
  VisionstrustTool,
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
  interpretSearchPrompt, interpretSynthesisResultsPrompt,
  prepareQueryPrompt, prepareSynthesisQueryPrompt,
  summarizeMessagesPrompt,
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
import {encodingForModel} from "@langchain/core/utils/tiktoken";

/**
 * Default function to call the model with all the tools and with the system prompt from agent.yaml
 * @param state
 */
export async function callModel(state: typeof GraphState.State) {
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
export function shouldContinue(state: typeof GraphState.State) {
  const messages = state.messages;
  const lastMessage = messages[messages.length - 1] as AIMessage;
  if (lastMessage.tool_calls?.length) {
    return "tools";
  }
  return "__end__";
}

/**
 * summarize history messages
 * @param state
 */
export async function summarizeMessages(state: typeof GraphState.State) {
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
export const validateQuery = new RunnableLambda({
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
export async function prepareQuery(state: typeof GraphState.State) {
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
export async function webSearch(state: typeof GraphState.State) {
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
export async function interpretSearch(state: typeof GraphState.State) {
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
export async function blueprints(state: typeof GraphState.State) {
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
 * Report agent workflow
 * use knowledge_vector
 * @description use
 * @param state
 */
export async function knowledge(state: typeof GraphState.State) {
  try {
    Logger.info({ message: "4 - 💡 Executing knowledge" });
    const knowledge = await knowledgeTool.invoke(state.interpretation);
    Logger.log({
      message: `⤷ Knowledge base retrieved: ${JSON.stringify(knowledge.map((element: any) => element.pageContent))}`,
    });
    return { ...state, knowledge: JSON.stringify(knowledge.map((element: any) => element.pageContent)) };
  } catch (error) {
    Logger.error({ message: (error as unknown as any).message });
    return { ...state, knowledge: "error", error };
  }
}

/**
 * Report agent workflow
 * use visionstrust_vector
 * @description use
 * @param state
 */
export async function visionstrustProductSheet(state: typeof GraphState.State) {
  try {
    Logger.info({ message: "5 - 💡 Executing visionstrust product sheet" });
    const productSheet = await VisionstrustTool.invoke("");
    Logger.log({
      message: `⤷ Product Sheet retrieved: ${JSON.stringify(productSheet.map((element: any) => element.pageContent))}`,
    });
    return {
      ...state,
      productSheet: JSON.stringify(productSheet.map((element: any) => element.pageContent))
    };
  } catch (error) {
    Logger.error({ message: (error as unknown as any).message });
    return { ...state, productSheet: "error", error };
  }
}

/**
 * Report agent workflow
 * use building_block_vector
 * @description use
 * @param state
 */
export async function buildingBlocks(state: typeof GraphState.State) {
  try {
    Logger.info({ message: "7 - 🧱 Executing buildingBlocks" });

    const buildingBlocks = await searchBuildingBlockTool.invoke(state.useCase);

    Logger.log({
      message: `⤷ Building blocks retrieved: ${buildingBlocks.length}`,
    });

    return { ...state, buildingBlocks: buildingBlocks.map((element: any) => element.pageContent) };
  } catch (error) {
    Logger.error({ message: (error as unknown as any).message });
    return { ...state, buildingBlocks: "error", error };
  }
}

/**
 * Report agent Workflow
 * Generate a use case
 */
export const generateUseCase = new RunnableLambda({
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
 * Report agent workflow
 * use offersSearchAgentTool
 * @description use state.useCase and output state.chatbotResults
 * @param state
 */
export async function chatbotSearch(state: typeof GraphState.State) {
  try {
    Logger.info({ message: "8 - 🤖 Asking synthesis agent" });

    const model = ModelSingletons.get();

    const prompt = [
      new SystemMessage(await agentSearchPrompt()),
      new HumanMessage(JSON.stringify(state.useCase)),
    ];
    const interpretation = await model.invoke(prompt);
    Logger.log({
      message: `⤷ Use case interpretation result before synthesis: ${JSON.stringify(interpretation, null, 2)}`,
    });

    const chatbotResults = await synthesisOffersSearchTool.invoke(interpretation);

    Logger.log({
      message: `⤷ Synthesis offer results: ${JSON.stringify(chatbotResults, null, 2)}`,
    });

    return { ...state, chatbotResults };
  } catch (error) {
    console.log(error)
    Logger.error({ message: (error as unknown as any).message });
    return { ...state, chatbotResults: "error", error: error };
  }
}

/**
 * Report agent workflow
 * use LLM
 * @description use all state to create a context and perform the systemPrompt and userPrompt to the LLM and generate a complete report
 * @param state
 */
// export async function generateReport(state: typeof GraphState.State) {
//   try {
//     Logger.info({ message: "9 - 📝 Executing generateReport" });
//
//     const model = new ChatMistralAI({
//       model: "mistral-large-latest",
//       temperature: 0.7,
//       maxTokens: 16000,
//       streaming: true,
//       apiKey: process.env.MISTRAL_API_KEY,
//     });
//
//
//     const contextTexts = `userMessage: ${state.userMessage},
//             query: ${state.query},
//             interpretation: ${state.interpretation},
//             useCase: ${state.useCase},
//             visionstrustProductSheet: ${state.productSheet},
//             knowledge: ${state.knowledge},
//             buildingBlocks: ${state.buildingBlocks},
//             chatbotResults: ${state.chatbotResults}`;
//
//     const prompt = [
//       new SystemMessage(await generateReportPrompt(state.system)),
//       new HumanMessage(userPrompt(contextTexts, state.userMessage, state.user)),
//     ];
//
//     Logger.log({message : JSON.stringify(prompt, null, 2)});
//
//     const report = await model.invoke(prompt);
//     const reportId = randomUUID();
//
//     const newMessage = {
//       type: "ai",
//       content: report?.content ?? report,
//       kwargs: { reportId },
//     };
//
//     return {
//       ...state,
//       messages: [...state.messages, newMessage],
//       reportId,
//       report: report?.content ?? report,
//     };
//   } catch (error) {
//     Logger.error({ message: (error as unknown as any).message });
//     return {
//       ...state,
//       messages: "error",
//       reportId: "error",
//       report: "error",
//       error,
//     };
//   }
// }
export async function generateReport(state: typeof GraphState.State) {
  try {
    Logger.info({ message: "9 - 📝 Executing generateReport with Mistral Large" });

    // MISTRAL LARGE : 128K tokens input + plus de tokens output
    // const model = new ChatMistralAI({
    //   model: "ministral-8b-latest", // 128K au lieu de 32K
    //   temperature: 0.7,
    //   maxTokens: 16000,
    //   streaming: true,
    //   apiKey: process.env.MISTRAL_API_KEY,
    // });

    const model = ModelSingletons.get().model;

    const contextTexts = `
    Generate a report with these inputs:
            ---
            **userMessage**: ${state.userMessage},
            --- END userMessage
            query: ${state.query},
            --- END query
            interpretation: ${state.interpretation},
            --- END interpretation
            useCase: ${state.useCase},
            --- END useCase
            visionstrustProductSheet: ${state.productSheet},
            --- END visionstrustProductSheet
            knowledge: ${state.knowledge},
            --- END knowledge
            buildingBlocks: ${state.buildingBlocks},
            --- END buildingBlocks
            chatbotResults: ${state.chatbotResults}
            --- END chatbotResults`;

    // Compter les tokens d'input
    const encoding = await encodingForModel("gpt-4");
    const inputTokens = encoding.encode(contextTexts).length;

    Logger.info({
      message: `Input tokens: ${inputTokens} / 128000 (${Math.round(inputTokens/1280)}%)`
    });

    if (inputTokens > 120000) {
      Logger.warn({ message: "⚠️ Context too large, truncation may occur" });
    }

    const systemPrompt = await generateReportPrompt(state.system);
    const systemTokens = encoding.encode(systemPrompt).length;

    Logger.info({
      message: `System prompt: ${systemTokens} tokens, Total input: ${inputTokens + systemTokens} tokens`
    });

    const prompt = [
      new SystemMessage(systemPrompt),
      new HumanMessage(contextTexts),
    ];

    // Streaming pour détecter les coupures
    let fullReport = "";
    let lastChunkTime = Date.now();
    let chunkCount = 0;
    const startTime = Date.now();

    const stream = await model.stream(prompt);

    for await (const chunk of stream) {
      const content = typeof chunk.content === 'string'
          ? chunk.content
          : JSON.stringify(chunk.content);

      fullReport += content;
      chunkCount++;
      lastChunkTime = Date.now();

      // Log pour débugger les coupures
      if (chunkCount % 50 === 0) {
        Logger.debug({
          message: `Chunk ${chunkCount}: ${fullReport.length} chars generated`
        });
      }
    }

    const duration = Date.now() - startTime;
    const outputTokens = encoding.encode(fullReport).length;

    Logger.info({
      message: `✅ Report complete: ${chunkCount} chunks, ${outputTokens} output tokens in ${duration}ms`
    });

    // Vérifier si la réponse semble incomplète
    const seemsIncomplete =
        !fullReport.endsWith('.') &&
        !fullReport.endsWith('!') &&
        !fullReport.endsWith('?') &&
        !fullReport.includes('##');

    if (seemsIncomplete || outputTokens >= 15500) {
      Logger.warn({
        message: `⚠️ Response may be incomplete: ${outputTokens} tokens, ends with: "${fullReport.slice(-50)}"`
      });
    }

    const reportId = randomUUID();

    const newMessage = {
      type: "ai",
      content: fullReport,
      kwargs: {
        reportId,
        inputTokens: inputTokens + systemTokens,
        outputTokens,
        totalTokens: inputTokens + systemTokens + outputTokens,
        duration,
        chunks: chunkCount,
        complete: !seemsIncomplete,
      },
    };

    return {
      ...state,
      messages: [...state.messages, newMessage],
      reportId,
      report: fullReport,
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
export const askForClarification = new RunnableLambda({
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
 * use synthesisOffersSearchTool
 * @description use state.useCase and output state.chatbotResults
 * @param state
 */
export async function prepareSynthesisQuery(state: typeof GraphState.State) {
  try {
    Logger.info({ message: "1 - ❓ Executing prepareSynthesisQuery" });
    const model = ModelSingletons.get().model;
    const prompt = [
      new SystemMessage(await prepareSynthesisQueryPrompt()),
      new HumanMessage(state.userMessage),
    ];
    const query = await model.invoke(prompt);
    Logger.info({ message: `⤷ Synthesis query: ${query.content}` });
    return { ...state, synthesisQuery: String(query.content) };
  } catch (error) {
    Logger.error({ message: (error as unknown as any).message });
    return { ...state, synthesisQuery: "error", error };
  }
}

/**
 * use synthesisOffersSearchTool
 * @description use state.useCase and output state.chatbotResults
 * @param state
 */
export async function offerSearch(state: typeof GraphState.State) {
  try {
    Logger.info({ message: "2 - 🎁 Executing offerSearch" });
    const synthesisResults = await synthesisOffersSearchTool.invoke(
        state.synthesisQuery,
    );
    Logger.info({ message: `⤷ Synthesis results: ${synthesisResults}` });
    return { ...state, synthesisResults };
  } catch (error) {
    Logger.error({ message: (error as unknown as any).message });
    return { ...state, synthesisQuery: "error", error: error };
  }
}

/**
 * use synthesisOffersSearchTool
 * @description use state.useCase and output state.chatbotResults
 * @param state
 */
export async function interpretSynthesisResults(state: typeof GraphState.State) {
  try {
    Logger.info({ message: "3 - ✅️ Executing interpretSynthesisResults" });
    const model = ModelSingletons.get().model;
    const prompt = [
      new SystemMessage(await interpretSynthesisResultsPrompt()),
      new HumanMessage((state.synthesisResults as unknown as any).toString()),
    ];
    const query = await model.invoke(prompt);
    Logger.info({ message: `⤷ Synthesis results interpretation: ${query.content}` });
    return { ...state, messages: [String(query.content)] };
  } catch (error) {
    Logger.error({ message: (error as unknown as any).message });
    return { ...state, synthesisInterpretation: "error", error };
  }
}
