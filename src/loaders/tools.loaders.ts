import {TavilySearch} from "@langchain/tavily";
import {tool} from "@langchain/core/tools";
import {z} from "zod";
import {StoreSingletons} from "../singletons/store.singletons";
import {HumanMessage, SystemMessage} from "@langchain/core/messages";
import {ModelSingletons} from "../singletons/model.singletons";
import '../configs/index.configs';
import {ToolNode} from "@langchain/langgraph/prebuilt";
import {GraphState} from "./configuration.loaders";
import {RecursiveCharacterTextSplitter} from "@langchain/textsplitters";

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
 * Ask Human tool
 */
const askHumanTool = tool((_) => {
    return "The human said XYZ";
}, {
    name: "askHuman",
    description: "Ask the human for input.",
    schema: z.string(),
});

/**
 * Tool for the synthesis agent
 */
const synthesisOffersSearchTool = tool(
    async (args) => {
        // fetch chat from synthesis agent
        const resp = await fetch(process.env.SYNTHESIS_OFFER_URL!, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({message: args})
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
        return await store.getRetrieverResult(input as unknown as string);
    },
    {
        name: "search_blueprints",
        description: "Search MongoDB by exact text match",
        schema: z.string().describe("The query to search for in MongoDB by exact text match."),
    }
);

/**
 * Generate use case tool
 */
const generateUseCaseTool = tool(
    async (input) => {
        const systemMsg = new SystemMessage(
            "You are a senior product analyst. Create a precise, actionable software use case from the provided analysis and web findings. Output concise JSON only."
        );

        // TODO usefull ?
        const instructions = new HumanMessage(
            JSON.stringify({
                task: "Generate a use case",
                analysis: input,
                rules: [
                    "Do not invent facts not present in analysis or web_results",
                    "Prefer short sentences and concrete steps",
                    "If information is missing, leave fields empty or omit"
                ]
            })
        );

        const model = ModelSingletons.get();

        return await model.invoke([systemMsg, input]);
    },
    {
        name: "generate_use_case",
        description:
            "After performing a web search and LLM analysis, convert the findings into a structured use case JSON. Input: { analysis: string, web_results?: Array<{title,url,snippet,content}>, query?: string }",
        schema: z.string().describe("interpretation produced by the LLM from prior research results.")
    }
);

/**
 * chunk big message to avoid chunk size error
 */
const chunkMessagesTool = tool(
    async (input) => {
        const safe = (input ?? {}) as { text: string; chunkSize?: number; chunkOverlap?: number };

        const splitter = new RecursiveCharacterTextSplitter({
            chunkSize: safe.chunkSize ?? 1000,
            chunkOverlap: safe.chunkOverlap ?? 100,
        });

        const docs = await splitter.createDocuments([safe.text]);

        return docs.map(d => d.pageContent);
    },
    {
        name: "chunk_messages",
        description: "Split too long message in chunks before sending it to the LLM",
        schema: z.object({
            text: z.string().describe("Text to split if too long."),
            chunkSize: z.number().optional().describe("Chunk max size."),
            chunkOverlap: z.number().optional().describe("Overlap between chunk."),
        }),
    }
);

/**
 *
 */
const searchInReportTool = tool(
    async (input) => {
        const store = StoreSingletons.get();

        return store.askReport(input as unknown as string)
    },
    {
        name: "search_report",
        description: "Search in report collection",
        schema: z.string().describe("The query to search for in MongoDB by exact text match."),

    }
);

const TOOLS = [webSearchTool, askHumanTool, synthesisOffersSearchTool, searchBlueprintsTool, generateUseCaseTool, chunkMessagesTool, searchInReportTool];

const toolNode = new ToolNode<typeof GraphState.State>(TOOLS);

export { webSearchTool, askHumanTool, synthesisOffersSearchTool, searchBlueprintsTool, generateUseCaseTool, TOOLS, toolNode, chunkMessagesTool, searchInReportTool }
