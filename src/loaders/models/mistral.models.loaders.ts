import {ChatMistralAI} from "@langchain/mistralai";
import {ModelLoaders} from "../model.loaders";
import {LoggersLibs as Logger} from "../../libs/loggers/loggers.libs";
import {AIMessage, BaseMessage, HumanMessage, SystemMessage} from "@langchain/core/messages";
import {systemPrompt, userPrompt} from "../../helpers/prompt.helpers";
import {StoreSingletons} from "../../singletons/store.singletons";
import {MongoDBChatMessageHistory} from "@langchain/mongodb";
import {ConversationTokenBufferMemory} from "langchain/memory";
import {ConversationChain} from "langchain/chains";
import {getChatHistoryCollection, getMongodbConnection} from "../connections/mongodb.connections.loaders";
import {Annotation, StateGraph} from "@langchain/langgraph";
import {tool} from "@langchain/core/tools";
import {ChatPromptTemplate, MessagesPlaceholder} from "@langchain/core/prompts";
import {MongoDBSaver} from "@langchain/langgraph-checkpoint-mongodb";
import {z} from "zod";
import {ToolNode} from "@langchain/langgraph/prebuilt";
import {getJson} from "serpapi";

/**
 * Mistral Model Loaders Class
 * Require MISTRAL_API_KEY
 * Require MODEL
 * @method getModelContextLength
 * @method invoke
 * @method useRAG
 * @method useAgent
 * @extends ModelLoaders
 * @description This class is used to load the Mistral model
 */
export class MistralModelsLoaders extends ModelLoaders{

    constructor() {

        const model = new ChatMistralAI({
            model: process.env.MODEL,
            temperature: parseInt(process.env.TEMPERATURE ?? '0.2') ,
        });

        super(model);

        this._model = model;
        this._store = StoreSingletons.get();

        this.contextLength = this.getModelContextLength(process.env.MODEL || "mistral-medium-2508")
    }

    /**
     * Get model context length
     * @param model
     * @return number
     * @description This method is used to get the context length of the model
     */
    getModelContextLength(model: string): number {
        const limits: Record<string, number> = {
            "magistral-medium-2507": 40000,
            "mistral-medium-2508": 128000,
        };
        return limits[model] || 4096;
    }

    /**
     * Invoke the model using the user message and return the output
     * @param message
     * @return Promise<string>
     * @description This method is used to invoke the model using the user message and return the output
     */
    public async invoke(message: any): Promise<string> {
        try{
            const maxChars = Math.floor(this.contextLength * 4 * 0.8);

            if (typeof message === "string" && message.length > maxChars) {
                message = message.slice(0, maxChars);
            }

            const response = await this.model.invoke(message);
            Logger.info({ message: `💬 Message Answered.` });
            return Array.isArray(response.content)? response.content[0].thinking[0].text : response.content?.toString();
        } catch(error){
            console.error(error);
            throw error;
        }

    }

    /**
     * Chain call the model using the user message and return the output
     * @param message
     * @return Promise<string>
     * @description This method is used to invoke the model using the user message and return the output
     */
    public async call(message: any): Promise<string> {
        try{

            if(!this.memory) throw Error('memory not set up.')

            //use chain with model and memory
            const chain = new ConversationChain({
                llm: this.model,
                memory: this.memory,
            });

            //response
            const response = await chain.call({ input: message });

            Logger.info({ message: `💬 Message Answered using memory.` });

            return response.response;
        } catch(error){
            console.error(error);
            throw error;
        }
    }

    /**
     * Use the model as a RAG and return the output of the model as a string
     * @param message
     * @param system
     * @param user
     * @param threadId
     * @return Promise<string>
     * @description This method is used to use the model as a RAG and return the output of the model as a string
     */
    public async useRAG(message: any, system: number, user: number, threadId?: string): Promise<string>{
        try {
            //get tops docs results from retriever
            const contextTexts = await this.store.getRetrieverResult(message);

            //memory
            if(threadId){

                const chatHistory = new MongoDBChatMessageHistory({
                    collection: await getChatHistoryCollection(),
                    sessionId: threadId,
                });

                this.memory = new ConversationTokenBufferMemory({
                    llm: this.model,
                    memoryKey: "history",
                    returnMessages: false,
                    chatHistory
                });

                return await this.call(
                    `${systemPrompt(system)}\n${userPrompt(contextTexts, message, user)}`
                );
            }

            //give system prompt + human message with context and message to LLM
            return await this.invoke([
                new SystemMessage(systemPrompt(system)),
                new HumanMessage(userPrompt(contextTexts, message, user))
            ]);

        } catch(error){
            console.error(error)
            throw error;
        }
    }

    /**
     * Use the model as an Agent and return the output of the model as a string
     * @param message
     * @param system
     * @param user
     * @param threadId
     * @return Promise<string>
     * @description This method is used to use the model as an Agent and return the output of the model as a string
     */
    public async useAgent(message: any, system: number, user: number, threadId?: string): Promise<string>{
        try {
            const GraphState = Annotation.Root({
                messages: Annotation<BaseMessage[]>({
                    reducer: (x, y) => x.concat(y),
                }),
            });

            // Define schemas for the tools, specifying the expected input
            const retrieveSchema = z.object({
                query: z.string().describe("The query to search for in MongoDB by exact text match."),
            });

            const similaritySchema = z.object({
                query: z.string().describe("The query to search for in MongoDB by semantic similarity."),
            });

            // Define the tools
            const retrieveTool = tool(
                async (query) => {
                    return await this.store.getRetrieverResult(query);
                },
                {
                    name: "search_mongo",
                    description: "Search MongoDB by exact text match",
                    schema: retrieveSchema,
                }
            );

            const similarityTool = tool(
                async (query) => {
                    return this.store.getSimilaritySearch(query);
                },
                {
                    name: "search_mongo_similarity",
                    description: "Search MongoDB by semantic similarity",
                    schema: similaritySchema,
                }
            );

            const externalChatTool = tool(
                async (args: { payload: any }) => {
                    // example using fetch - adapt with your auth
                    const resp = await fetch(process.env.EXTERNAL_CHAT_URL!, {
                        method: "POST",
                        headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.EXTERNAL_CHAT_KEY}` },
                        body: JSON.stringify(args.payload),
                    });
                    const data = await resp.json();
                    // return string body (agent expects strings)
                    return typeof data === "string" ? data : JSON.stringify(data);
                },
                {
                    name: "external_chat_api",
                    description: "Call the external chatbot API. Input: { payload: object }",
                },
            );

            const webSearchTool= tool(
                async (args) => {
                    try{
                        const response = await getJson({
                            engine: "google",
                            api_key: process.env.SERPAPI_KEY,
                            q: args,
                        });
                        console.log(response);
                        return response;
                    } catch(error){
                        console.error(error)
                    }
                },
                {
                name: "web_search",
                description: "Search the web for up-to-date info. Input: { query: string }",
                }
            );

            const tools = [retrieveTool, similarityTool, externalChatTool, webSearchTool];
            const modelWithTools = this._model.bindTools(tools);

            const toolNode = new ToolNode<typeof GraphState.State>(tools);

            async function callModel(state: typeof GraphState.State) {
                const prompt = ChatPromptTemplate.fromMessages([
                    [
                        "system",
                        systemPrompt(system),
                    ],
                    new MessagesPlaceholder("messages"),
                ]);

                const formattedPrompt = await prompt.formatMessages({
                    messages: state.messages,
                });

                // Invoke the model that has the tools bound to it
                const result = await modelWithTools.invoke(formattedPrompt);

                // Normalisation des tool calls si besoin
                if ((result as any).tool_call) {
                    const tc = (result as any).tool_call;
                    (result as any).tool_calls = [
                        {
                            name: tc.function,
                            args: tc.parameters,
                        },
                    ];
                }

                return {messages: [result]};
            }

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

            const workflow = new StateGraph(GraphState)
                .addNode("agent", callModel)
                .addNode("tools", toolNode)
                .addEdge("__start__", "agent")
                .addConditionalEdges("agent", shouldContinue)
                .addEdge("tools", "agent");

            const client = await getMongodbConnection(process.env.MONGODB_URI || process.env.MONGODB_VECTOR_URI || '')

            const checkpointer = new MongoDBSaver({ client, dbName: process.env.VECTOR_DB || process.env.DB });

            const app = workflow.compile({checkpointer});

            const finalState = await app.invoke(
                {
                    messages: [new HumanMessage(message)],
                },
                {recursionLimit: 15, configurable: {thread_id: threadId}}
            );

            return `${finalState.messages[finalState.messages.length - 1].content ?? finalState.messages[finalState.messages.length - 1]}`;
        } catch (error) {
            Logger.error({ message: "⛔ Retrieving failed" });
            console.error(error);
            throw error;
        }
    }
}
