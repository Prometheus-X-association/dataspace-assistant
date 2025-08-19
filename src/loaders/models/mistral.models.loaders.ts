import { ChatMistralAI } from "@langchain/mistralai";
import {ModelLoaders} from "../model.loaders";
import {Logger} from "../../libs/loggers";

export class MistralModelsLoaders extends ModelLoaders{

    constructor() {
        super(new ChatMistralAI({
            model: process.env.MODEL,
            temperature: parseInt(process.env.TEMPERATURE ?? '0.2') ,
        }));

        this.contextLength = this.getModelContextLength(process.env.MODEL || "mistral-medium-2508")
    }

    getModelContextLength(model: string): number {
        const limits: Record<string, number> = {
            "magistral-medium-2507": 40000,
            "mistral-medium-2508": 128000,
        };
        return limits[model] || 4096;
    }

    public async invoke(message: any): Promise<string> {
        const maxChars = Math.floor(this.contextLength * 4 * 0.8);

        if (typeof message === "string" && message.length > maxChars) {
            message = message.slice(0, maxChars);
        }

        const response = await this.model.invoke(message);
        console.log("RESPONSE IN MISTRAL MODEL", JSON.stringify(response.content))
        Logger.info({ message: `💬 Message Answered.` });
        return Array.isArray(response.content)? response.content[0].thinking[0].text : response.content?.toString();
    }
}
