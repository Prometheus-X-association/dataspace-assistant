import {
    AIMessage,
    HumanMessage,
    SystemMessage,
    ToolMessage,
} from "@langchain/core/messages";
import {StateGraph} from "@langchain/langgraph";
import {ModelSingletons} from "../singletons/model.singletons";
import {
    chunkMessagesTool,
    generateUseCaseTool,
    searchBlueprintsTool,
    synthesisOffersSearchTool,
    toolNode,
    TOOLS,
    webSearchTool
} from "./tools.loaders";
import {GraphState} from "./configuration.loaders";
import {ChatPromptTemplate, MessagesPlaceholder} from "@langchain/core/prompts";
import {systemPrompt, userPrompt} from "../helpers/prompt.helpers";
import {Logger} from "../libs/loggers/index.loggers.libs";
import {StoreSingletons} from "../singletons/store.singletons";
import {randomUUID} from "node:crypto";

// Map tools by name for controlled execution and phase updates
const toolsByName: Record<string, any> = {};
for (const t of TOOLS as any[]) {
    const n = (t as any).name ?? (t as any)._lc_kwargs?.name;
    if (n) toolsByName[n] = t;
}

/**
 * Default function to call the model with all the tools and with the system prompt from agent.yaml
 * @param state
 */
async function callModel(state: typeof GraphState.State) {
    const model = ModelSingletons.get().model;

    const modelWithTools = model.bindTools(TOOLS);

    const prompt = ChatPromptTemplate.fromMessages([
        [
            "system",
            systemPrompt(state.system),
        ],
        new MessagesPlaceholder("messages"),
    ]);

    console.log(state.report)

    const formattedPrompt = await prompt.formatMessages({
        messages: state.messages,
    });

    // Invoke the model that has the tools bound to it
    const result = await modelWithTools.invoke(formattedPrompt);

    console.log(result)

    return {messages: [result] };
}

/**
 * Should continue function to use with the callModel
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
 * Report agent workflow
 * Use the LLM to prepare the message of the user to perform a web search
 * @description use state.userMessage and output state.query
 * @param state
 */
async function prepareQuery(state: typeof GraphState.State){
    Logger.info({ message: "❓ Executing prepareQuery" })
    const model = ModelSingletons.get().model;
    const prompt = [
        // new SystemMessage("You are an assistant that extracts a search query from user input."),
        new SystemMessage("You are an assistant that extracts a search query from user input. return only the search query"),
        new HumanMessage(state.userMessage),
    ];
    const query = await model.invoke(prompt);
    return { ...state, query: String(query.content) };
}

/**
 * Report agent workflow
 * Use webSearchTool to perform a web search
 * @description use state.query and output state.webResults
 * @param state
 */
async function webSearch(state: typeof GraphState.State) {
    Logger.info({ message: "🌐 Executing webSearch" })
    const results = await webSearchTool.invoke({ query: state.query});
    return { ...state, webResults: results };
}

/**
 * Report agent workflow
 * use LLM to interpret the web search results
 * @description use state.webResults and output state.interpretation
 * @param state
 */
async function interpretSearch(state: typeof GraphState.State){
    Logger.info({ message: "🤔 Executing interpretSearch" })
    const model = ModelSingletons.get();
    const prompt = [
        new SystemMessage("You are a product analyst. Summarize the web search results."),
        new HumanMessage(JSON.stringify(state.webResults)),
    ];
    const interpretation = await model.invoke(prompt);
    return { ...state, interpretation: String(interpretation) };
}

/**
 * Report agent workflow
 * use searchBlueprintsTool
 * @description use state.interpretation and output state.blueprints
 * @param state
 */
async function blueprints(state: typeof GraphState.State){
    Logger.info({ message: "🗺️ Executing blueprints" })
    const blueprints = await searchBlueprintsTool.invoke(state.interpretation);
    return { ...state, blueprints: String(blueprints) };
}

/**
 * Report agent workflow
 * use generateUseCaseTool
 * @description use state.interpretation and output state.useCase
 * @param state
 */
async function generateUseCase(state: typeof GraphState.State) {
    Logger.info({ message: "➡️ Executing generate_use_case tool" })
    const result = await generateUseCaseTool.invoke(state.interpretation);
    return { ...state, useCase : result };
}

/**
 * Report agent workflow
 * use synthesisOffersSearchTool
 * @description use state.useCase and output state.chatbotResults
 * @param state
 */
async function chatbotSearch(state: typeof GraphState.State){
    Logger.info({ message: "🤖 Executing chatbotSearch" })
    const chatbotResults = await synthesisOffersSearchTool.invoke(state.useCase)
    return { ...state, chatbotResults };
}

/**
 * Report agent workflow
 * use LLM
 * @description use all state to create a context and perform the systemPrompt and userPrompt to the LLM and generate a complete report
 * @param state
 */
async function generateReport(state: typeof GraphState.State){
    Logger.info({ message: "📝 Executing generateReport" })
    const model = ModelSingletons.get();

    const contextTexts =
            `userMessage: ${state.userMessage},
            query: ${state.query},
            interpretation: ${state.interpretation},
            blueprints: ${state.blueprints},
            useCase: ${state.useCase},
            chatbotResults: ${state.chatbotResults}`

    const prompt = [
        new SystemMessage(systemPrompt(state.system)),
        new HumanMessage(userPrompt(contextTexts, state.userMessage, state.user)),
    ];
    const report = await model.invoke(prompt);
    const reportId = randomUUID();

    const newMessage = {
        type: "ai",
        content: "Rapport généré et stocké",
        kwargs: { reportId }, // seulement l'ID
    };

    return {
        ...state,
        messages: [...state.messages, newMessage], // message léger
        reportId,
        outputToUser: String(report), // ici tu renvoies le texte complet
        report
    };
}

/**
 * Report agent workflow
 * use store to store chunk of report
 * @param state
 */
async function storeReport(state: typeof GraphState.State){
    Logger.info({ message: "🛒 Executing storeReport" })
    const store = StoreSingletons.get()
    const chunks = await chunkMessagesTool.invoke({
        text: state.report,
        chunkSize: 1000,
        chunkOverlap: 100,
    });

    // Stockage dans un vector store (ex FAISS ou Pinecone)
    await store.storeReport(state.reportId,
        chunks.map((c, i) => c)
    )

    return { ...state }; // référence au lieu du texte complet
}

/**
 * LangGraph workflow
 * By default callModel, shouldContinue and the tools are used
 * if the query param type is set to report the report worflow will be used
 * @param type string
 */
export const agentWorkflow = (type?: string) => {
    const workflow = new StateGraph(GraphState)

    if(type && type === 'report'){
        Logger.info({message: "Report agent workflow"})
        workflow
            .addNode("LLM_prepare_query", prepareQuery)
            .addNode("WebSearch", webSearch)
            .addNode("LLM_interpret_search", interpretSearch)
            .addNode("Blueprints", blueprints)
            .addNode("LLM_generate_use_case", generateUseCase)
            .addNode("LLM_chatbot_search", chatbotSearch)
            .addNode("LLM_generate_report", generateReport)
            .addNode("Store_report", storeReport)
            .addEdge("__start__", "LLM_prepare_query")
            .addEdge("LLM_prepare_query", "WebSearch")
            .addEdge("WebSearch", "LLM_interpret_search")
            .addEdge("LLM_interpret_search", "Blueprints")
            .addEdge("Blueprints", "LLM_generate_use_case")
            .addEdge("LLM_generate_use_case", "LLM_chatbot_search")
            .addEdge("LLM_chatbot_search", "LLM_generate_report")
            .addEdge("LLM_generate_report", "Store_report")
            .addEdge("Store_report", "__end__");
    } else {
        Logger.info({message: "Default agent workflow"})
        workflow
            .addNode("agent", callModel)
            .addNode("tools", toolNode)
            .addEdge("__start__", "agent")
            .addConditionalEdges("agent", shouldContinue)
            .addEdge("tools", "agent");
    }

    return workflow
}
