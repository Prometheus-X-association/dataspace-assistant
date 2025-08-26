import { ChatOpenAI } from "@langchain/openai";
import {ModelLoaders} from "../model.loaders";
import {LoggersLibs as Logger} from "../../libs/loggers/loggers.libs";
import {HumanMessage, SystemMessage} from "@langchain/core/messages";
import {systemPrompt, userPrompt} from "../../helpers/prompt.helpers";
import {StoreSingletons} from "../../singletons/store.singletons";

/**
 * Local Model Loaders Class
 * Require OPENAI_API_KEY
 * Require MODEL
 * @extends ModelLoaders
 * @description This class is used to load the OpenAI model
 */
export class LocalModelsLoaders extends ModelLoaders{

    /**
     * Constructor
     * @description This constructor is used to initialize the OpenAI model
     */
    constructor() {
        const model = new ChatOpenAI({
            model: process.env.MODEL || "gemma-3-1b-it-GGUF",
            configuration: {
                baseURL: process.env.MODEL_URL || "http://localhost:8000/v1",
            },
            temperature: parseFloat(process.env.TEMPERATURE ?? "0.2"),
        });

        super(model);

        this._model = model;
        this._store = StoreSingletons.get();

        this.contextLength = this.getModelContextLength(process.env.MODEL || "gpt-4o-mini")
    }

    /**
     * Get the context length of the model
     * @description This method is used to get the context length of the model
     * @param model
     * @return {number}
     */
    getModelContextLength(model: string): number {
        const limits: Record<string, number> = {
            "gpt-4o-mini": 128000,
            "gpt-4o": 128000,
            "gpt-4-turbo": 128000,
            "gpt-3.5-turbo": 16000
        };
        return limits[model] || 4096;
    }

    /**
     * Invoke the model using the user message and return the output
     * @description This method is used to invoke the model using the user message and return the output
     * @param message
     * @return {Promise<string>}
     */
    public async invoke(message: any): Promise<string> {
        try{
            const maxChars = Math.floor(this.contextLength * 4 * 0.8);

            if (typeof message === "string" && message.length > maxChars) {
                message = message.slice(0, maxChars);
            }

            const response = await this.model.invoke(message);
            Logger.info({ message: `💬 Message Answered.` });
            return response.content?.toString() || "";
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
     * @return {Promise<string>}
     */
    public async useRAG(message: any, system: number, user: number): Promise<string>{
        try{
            const contextTexts = await this.store.getRetrieverResult(message);

            return await this.invoke([
                new SystemMessage(systemPrompt(system)),
                new HumanMessage(userPrompt(contextTexts, message, user))
            ]);
        } catch(error){
            console.error(error);
            throw error;
        }
    }

    /**
     * Use the model as an Agent and return the output
     * @description This method is used to use the model as an Agent and return the output
     * @param message
     * @param system
     * @param user
     * @return {Promise<string>}
     */
    public async useAgent(message: any, system: number, user: number): Promise<string>{
        try{
            const contextTexts = await this.store.getRetrieverResult(message);

            return await this._model.invoke([
                new SystemMessage(systemPrompt(system)),
                new HumanMessage(userPrompt(contextTexts, message, user))
            ]);
        } catch(error){
            console.error(error);
            throw error;
        }
    }
}
