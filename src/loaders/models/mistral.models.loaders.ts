import { ChatMistralAI } from "@langchain/mistralai";
import { ModelLoaders } from "../model.loaders";
import { LoggersLibs as Logger } from "../../libs/loggers/loggers.libs";
import { HumanMessage } from "@langchain/core/messages";
import { systemPrompt, userPrompt } from "../../helpers/prompt.helpers";
import { StoreSingletons } from "../../singletons/store.singletons";
import { MongoDBChatMessageHistory } from "@langchain/mongodb";
import { ConversationTokenBufferMemory } from "langchain/memory";
import { ConversationChain } from "langchain/chains";
import {
    getChatHistoryCollection,
    getMongodbSaver,
} from "../connections/mongodb.connections.loaders";
import { agentWorkflow, storeReport } from "../graph.loaders";
import { randomUUID } from "node:crypto";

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
export class MistralModelsLoaders extends ModelLoaders {
    constructor() {
        const model = new ChatMistralAI({
            model: process.env.MODEL,
            temperature: parseInt(process.env.TEMPERATURE ?? "0.2"),
        });

        super(model);

        this._model = model;
        this._store = StoreSingletons.get();

        this.contextLength = this.getModelContextLength(
            process.env.MODEL || "mistral-medium-2508",
        );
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
    public async invoke(message: string): Promise<string> {
        try {
            const maxChars = Math.floor(this.contextLength * 4 * 0.8);

            if (message.length > maxChars) {
                message = message.slice(0, maxChars);
            }

            const response = await this.model.invoke(message);
            Logger.info({ message: `💬 Message Answered.` });
            return Array.isArray(response.content)
                ? response.content[0].thinking[0].text
                : response.content?.toString();
        } catch (error) {
            throw error;
        }
    }

    /**
     * Chain call the model using the user message and return the output
     * @return Promise<string>
     * @description This method is used to invoke the model using the user message and return the output
     */
    public async call(message: string): Promise<string> {
        try {
            if (!this.memory) throw Error("memory not set up.");

            //use chain with model and memory
            const chain = new ConversationChain({
                llm: this.model,
                memory: this.memory,
            });

            //response
            const response = await chain.call({ input: message });

            Logger.info({ message: `💬 Message Answered using memory.` });

            return response.response;
        } catch (error) {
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
    public async useRAG(
        message: string,
        system: number,
        user: number,
        threadId?: string,
    ): Promise<string> {
        try {
            //get tops docs results from retriever
            const contextTexts = await this.store.getRetrieverResult(message);

            //memory
            const chatHistory = new MongoDBChatMessageHistory({
                collection: await getChatHistoryCollection(),
                sessionId: threadId!,
            });

            this.memory = new ConversationTokenBufferMemory({
                llm: this.model,
                memoryKey: "history",
                returnMessages: false,
                chatHistory,
            });

            return await this.call(
                `${systemPrompt(system)}\n${userPrompt(contextTexts, message, user)}`,
            );
        } catch (error) {
            throw error;
        }
    }

    /**
     * Use the model as an Agent and return the output of the model as a string
     * @param message
     * @param system
     * @param user
     * @param type
     * @param threadId
     * @return Promise<string>
     * @description This method is used to use the model as an Agent and return the output of the model as a string
     */
    public async useAgent(
        message: string,
        system: number,
        user: number,
        type?: string,
        threadId?: string,
    ): Promise<string> {
        try {
            const app = (await agentWorkflow(type, threadId)).compile({
                checkpointer: await getMongodbSaver(),
            });

            const finalState = await app.invoke(
                {
                    messages: [
                        new HumanMessage({
                            id: randomUUID(),
                            content: message,
                        }),
                    ],
                    system,
                    user,
                    userMessage: message,
                },
                { recursionLimit: 15, configurable: { thread_id: threadId } },
            );

            if (type === "report") {
                //store report
                if (finalState.report) {
                    storeReport(finalState, threadId);
                }

                return `${finalState.suggestion || (finalState.messages[finalState.messages.length - 1].content ?? finalState.messages[finalState.messages.length - 1])}`;
            } else {
                return `${finalState.messages[finalState.messages.length - 1].content ?? finalState.messages[finalState.messages.length - 1]}`;
            }
        } catch (error) {
            Logger.error({ message: "⛔ Mistral useAgent error" });
            throw error;
        }
    }
}
