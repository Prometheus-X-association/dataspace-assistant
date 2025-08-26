import {getAgentConfiguration} from "./configuration.helpers";
import Handlebars from "handlebars";

/**
 * System prompt
 * @description This function is used to get the system prompt by index
 * @param index
 * @return {string}
 */
export const systemPrompt = (index: number ): string => {
    const prompts = getAgentConfiguration().systemPrompt;

    return index <= prompts.length - 1 ? prompts[index] : prompts[0];
}

/**
 * User prompt
 * @description This function is used to get the user prompt from the configuration yaml by index
 * @param contextTexts
 * @param message
 * @param index
 * @return {string}
 */
export const userPrompt = (contextTexts: string, message: string, index: number): string => {
    const prompts = getAgentConfiguration()?.userPrompt
        .map((template: any) => Handlebars.compile(template)({contextTexts, message}))

    return index <= prompts.length - 1 ? prompts[index] : prompts[0];
};