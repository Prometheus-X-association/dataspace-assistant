import { TavilySearch } from "@langchain/tavily";
import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { StoreSingletons } from "../singletons/store.singletons";
import "../configs/index.configs";
import { ToolNode } from "@langchain/langgraph/prebuilt";
import { GraphState } from "./configuration.loaders";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import {
    getBuildingBlockCollection, getBuildingBlockSummaryCollection,
    getFileVectorCollection,
    getKnowledgeVectorCollection,
    getOfferVectorCollection,
    getVisionstrustVectorCollection,
} from "./connections/mongodb.connections.loaders";

/**
 * Tavily web search tool
 */
const webSearchTool = new TavilySearch({
  tavilyApiKey: process.env.TAVILY_API_KEY,
  maxResults: 5,
  topic: "general",
  searchDepth: "basic",
});

/**
 * Tool for the synthesis agent
 */
const offersSearchAgentTool = tool(
  async (args) => {
    // fetch chat from synthesis agent
    const resp = await fetch(process.env.SYNTHESIS_OFFER_URL!, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: args }),
    });
    const data = await resp.json();

    // return string body (agent expects strings)
    return typeof data === "string" ? data : JSON.stringify(data);
  },
  {
    name: "synthesis_offers_search",
    description: "Call the external chatbot API.",
  },
);

/**
 * Blueprint tool
 */
const searchBlueprintsTool = tool(
  async (input) => {
    const store = StoreSingletons.get();
    return await store.getRetrieverResult(
      input as unknown as string,
      await getFileVectorCollection(),
    );
  },
  {
    name: "search_blueprints",
    description: "Search MongoDB by exact text match",
    schema: z
      .string()
      .describe("The query to search for in MongoDB by exact text match."),
  },
);

/**
 * Building Block tool
 */
const searchBuildingBlockTool = tool(
  async (input) => {
    const store = StoreSingletons.get();
      // return await store.getRetrieverResult(
      //     input as unknown as string,
      //     await getBuildingBlockCollection(),
      // );
    return await store.getCollectionDocuments(
      await getBuildingBlockSummaryCollection(),
    );
  },
  {
    name: "search_building_block",
    description: "Search MongoDB by exact text match",
    schema: z
      .string()
      .describe("The query to search for in MongoDB by exact text match."),
  },
);

/**
 * Knowledge tool
 */
const knowledgeTool = tool(
  async (input) => {
    const store = StoreSingletons.get();
    return await store.getCollectionDocuments(
      await getKnowledgeVectorCollection(),
    );
  },
  {
    name: "search_knowledge",
    description: "Search MongoDB by exact text match",
    schema: z
      .string()
      .describe("The query to search for in MongoDB by exact text match."),
  },
);

/**
 * Visionstrust product details tool
 */
const VisionstrustTool = tool(
  async (input) => {
    const store = StoreSingletons.get();
    return await store.getCollectionDocuments(
      await getVisionstrustVectorCollection(),
    );
  },
  {
    name: "search_visionstrust",
    description: "Search MongoDB by exact text match",
    schema: z
      .string()
      .describe("The query to search for in MongoDB by exact text match."),
  },
);

/**
 * synthesis offer tool
 */
const synthesisOffersSearchTool = tool(
  async (input) => {
    const store = StoreSingletons.get();
    return await store.getRetrieverResult(input as unknown as string, await getOfferVectorCollection());
  },
  {
    name: "search_offers",
    description: "Search MongoDB by exact text match",
    schema: z
      .string()
      .describe("The query to search for in MongoDB by exact text match."),
  },
);

/**
 * Onboarding tool
 */
const onboardingSearchTool = tool(
  async (input) => {
    const store = StoreSingletons.get();
    return await store.getRetrieverResult(
      input as unknown as string,
      await getOfferVectorCollection(),
    );
  },
  {
    name: "search_onboarding",
    description: "Search MongoDB by exact text match",
    schema: z
      .string()
      .describe("The query to search for in MongoDB by exact text match."),
  },
);

/**
 * chunk big message to avoid chunk size error
 */
const chunkMessagesTool = tool(
  async (input) => {
    const safe = (input ?? {}) as {
      text: string;
      chunkSize?: number;
      chunkOverlap?: number;
    };

    const splitter = new RecursiveCharacterTextSplitter({
      chunkSize: safe.chunkSize ?? 1000,
      chunkOverlap: safe.chunkOverlap ?? 100,
    });

    const docs = await splitter.createDocuments([safe.text]);

    return docs.map((d) => d.pageContent);
  },
  {
    name: "chunk_messages",
    description:
      "Split too long message in chunks before sending it to the LLM",
    schema: z.object({
      text: z.string().describe("Text to split if too long."),
      chunkSize: z.number().optional().describe("Chunk max size."),
      chunkOverlap: z.number().optional().describe("Overlap between chunk."),
    }),
  },
);

/**
 *
 */
const searchInReportTool = tool(
  async (input) => {
    const store = StoreSingletons.get();

    return store.askReport(input as unknown as string);
  },
  {
    name: "search_report",
    description: "Search in report collection",
    schema: z
      .string()
      .describe("The query to search for in MongoDB by exact text match."),
  },
);

const TOOLS = [
  webSearchTool,
  searchInReportTool,
  offersSearchAgentTool,
  searchBuildingBlockTool,
  knowledgeTool,
];

const toolNode = new ToolNode<typeof GraphState.State>(TOOLS);

export {
  webSearchTool,
  synthesisOffersSearchTool,
  searchBlueprintsTool,
  TOOLS,
  toolNode,
  chunkMessagesTool,
  searchInReportTool,
  offersSearchAgentTool,
  onboardingSearchTool,
  searchBuildingBlockTool,
  knowledgeTool,
  VisionstrustTool
};
