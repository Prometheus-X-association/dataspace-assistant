import {ChatMistralAI} from "@langchain/mistralai";
import {ModelLoaders} from "../model.loaders";
import {LoggersLibs as Logger} from "../../libs/loggers/loggers.libs";
import {HumanMessage, SystemMessage} from "@langchain/core/messages";
import {systemPrompt, userPrompt} from "../../helpers/prompt.helpers";
import {StoreSingletons} from "../../singletons/store.singletons";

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
     * Use the model as a RAG and return the output of the model as a string
     * @param message
     * @param system
     * @param user
     * @return Promise<string>
     * @description This method is used to use the model as a RAG and return the output of the model as a string
     */
    public async useRAG(message: any, system: number, user: number): Promise<string>{
        try {
            //get tops docs results from retriever
            const contextTexts = await this.store.getRetrieverResult(message);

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
     * @return Promise<string>
     * @description This method is used to use the model as an Agent and return the output of the model as a string
     */
    public async useAgent(message: any, system: number, user: number): Promise<string>{
        try{
            const contextTexts = await this.store.getRetrieverResult(message);

            return await this.invoke([
                new SystemMessage(systemPrompt(system)),
                new HumanMessage(userPrompt(contextTexts, message, user))
            ]);
        } catch(error){
            console.error(error)
            throw error;
        }
    }
}
