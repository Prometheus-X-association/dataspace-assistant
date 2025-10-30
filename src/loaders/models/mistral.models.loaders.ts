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
import { storeReport } from "../graph.loaders";
import { randomUUID } from "node:crypto";
import {
    defaultAgentWorkflow,
    reportAgentWorkflow,
    synthesisMatchingAgentWorkflow,
} from "../workflow.loaders";
import {Collection, Document as MongoDocument} from "mongodb";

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
    }

    /**
     * Invoke the model using the user message and return the output
     * @param message
     * @return Promise<string>
     * @description This method is used to invoke the model using the user message and return the output
     */
    public async invoke(message: string): Promise<string> {
        try {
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
     * @param collection
     * @param prompt
     * @return Promise<string>
     * @description This method is used to use the model as a RAG and return the output of the model as a string
     */
    public async useRAG(
        message: string,
        system: number,
        user: number,
        threadId?: string,
        collection?: Collection<MongoDocument>,
        prompt?: string
    ): Promise<string> {
        try {
            const contextTexts = await this.store.getRetrieverResult(message, collection);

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
                `${prompt ?? systemPrompt(system)}\n${userPrompt(contextTexts, message, user)}`,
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
            switch (type) {
                case "report": {
                    const app = (await reportAgentWorkflow()).compile({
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
                        {
                            recursionLimit: 15,
                            configurable: { thread_id: threadId },
                        },
                    );

                    const lastMessage =
                        finalState.messages[finalState.messages.length - 1]
                            .content ??
                        finalState.messages[finalState.messages.length - 1];

                    if (finalState.report) {
                        storeReport(finalState, threadId);
                    }
                    return `${finalState.suggestion || lastMessage}`;
                }
                case "synthesis-matching": {
                    const app = (
                        await synthesisMatchingAgentWorkflow()
                    ).compile({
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
                        {
                            recursionLimit: 15,
                            configurable: { thread_id: threadId },
                        },
                    );

                    const lastMessage =
                        finalState.messages[finalState.messages.length - 1]
                            .content ??
                        finalState.messages[finalState.messages.length - 1];

                    return `${lastMessage}`;
                }
                default: {
                    const app = (await defaultAgentWorkflow()).compile({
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
                        {
                            recursionLimit: 15,
                            configurable: { thread_id: threadId },
                        },
                    );

                    const lastMessage =
                        finalState.messages[finalState.messages.length - 1]
                            .content ??
                        finalState.messages[finalState.messages.length - 1];

                    return `${lastMessage}`;
                }
            }
        } catch (error) {
            Logger.error({ message: "⛔ Mistral useAgent error" });
            throw error;
        }
    }
}
