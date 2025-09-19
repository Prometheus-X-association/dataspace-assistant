import {ChatOllama} from "@langchain/ollama";
import {ModelLoaders} from "../model.loaders";
import {LoggersLibs as Logger} from "../../libs/loggers/loggers.libs";
import {AIMessage, BaseMessage, HumanMessage, SystemMessage} from "@langchain/core/messages";
import {StoreSingletons} from "../../singletons/store.singletons";
import {systemPrompt, userPrompt} from "../../helpers/prompt.helpers";
import {Annotation, StateGraph} from "@langchain/langgraph";
import {tool} from "@langchain/core/tools";
import {ToolNode} from "@langchain/langgraph/prebuilt";
import {ChatPromptTemplate, MessagesPlaceholder} from "@langchain/core/prompts";
import {getChatHistoryCollection, getMongodbConnection} from "../connections/mongodb.connections.loaders";
import {MongoDBSaver} from "@langchain/langgraph-checkpoint-mongodb";
import {ConversationChain} from "langchain/chains";
import {MongoDBChatMessageHistory} from "@langchain/mongodb";
import {ConversationTokenBufferMemory} from "langchain/memory";

/**
 * Ollama Model Loaders Class
 * Require a local Ollama running
 * Require MODEL
 * Require MODEL_URL
 * Require TEMPERATURE
 * @description This class is used to load the Ollama model
 * @extends ModelLoaders
 */
export class OllamaModelsLoaders extends ModelLoaders{
    /**
     * Constructor
     * @description This constructor is used to initialize the Ollama model
     */
    constructor() {
        const chat = new ChatOllama({
            baseUrl: process.env.MODEL_URL,
            model: process.env.MODEL,
            temperature: parseInt(process.env.TEMPERATURE ?? '0.2') ,
        });
        super(chat);
        this._model = chat;
        this._store = StoreSingletons.get();
    }

    /**
     * Invoke the model using the user message and return the output
     * @description This method is used to invoke the model using the user message and return the output
     * @param message
     * @return {Promise<string>}
     */
    public async invoke(message: any): Promise<string> {
        try{
            const response = await this.model.invoke(message)
            Logger.info({ message: `💬 Message Answered.` });
            return response.text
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
     * Use the model as a RAG and return the output
     * @description This method is used to use the model as a RAG and return the output
     * @param message
     * @param system
     * @param user
     * @param threadId
     * @return {Promise<string>}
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
     * Use the model as an Agent and return the output
     * @description This method is used to use the model as an Agent and return the output
     * @param message
     * @param system
     * @param user
     * @param threadId
     * @return {Promise<string>}
     */
    public async useAgent(message: any, system: number, user: number, threadId?: string): Promise<string | undefined>{
        try {
            Logger.log({ message: "Processing message through the Mongo Atlas Agent" });

            const GraphState = Annotation.Root({
                messages: Annotation<BaseMessage[]>({
                    reducer: (x, y) => x.concat(y),
                }),
            });

            const retrieveTool = tool(
                async (query: string) => {
                    return this.store.getRetrieverResult(query);
                },
                {
                    name: "search_mongo",
                    description: "Retrieve offers from MongoDB Atlas (fields: id, name, url, marketplace, description, type, provider, pricing, termsOfUse).",
                }
            );

            const similarityTool = tool(
                async (query: string) => {
                    return this.store.getSimilaritySearch(query);
                },
                {
                    name: "search_mongo_similarity",
                    description: "Similarity offers from MongoDB Atlas (fields: id, name, url, marketplace, description, type, provider, pricing, termsOfUse).",
                }
            );

            const tools = [retrieveTool, similarityTool];

            // We can extract the state typing via `GraphState.State`
            const toolNode = new ToolNode<typeof GraphState.State>(tools);

            const m = this.model.bindTools(tools);

            async function callModel(state: typeof GraphState.State) {
                const prompt = ChatPromptTemplate.fromMessages([
                    [
                        "system",
                        systemPrompt(system)
                    ],
                    new MessagesPlaceholder("messages"),
                ]);
                const formattedPrompt = await prompt.formatMessages({
                    time: new Date().toISOString(),
                    tool_names: tools.map((tool: { name: any; }) => tool.name).join(", "),
                    messages: state.messages,
                });
                const result = await m.invoke(formattedPrompt);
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

            const client = await getMongodbConnection(process.env.MONGODB_URI ?? "")

            const checkpointer = new MongoDBSaver({client, dbName: process.env.DB});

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

    /**
     * Get the context length of the model
     * @description This method is used to get the context length of the model
     * @param model
     * @return {number}
     */
    getModelContextLength(model: string): number {
        return 0;
    }
}