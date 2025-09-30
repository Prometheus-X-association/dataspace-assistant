import { getAgentConfiguration } from "./configuration.helpers";
import Handlebars from "handlebars";
import { modelSchema, zodSchemaToDoc } from "../libs/models/models.libs";

/**
 * System prompt
 * @description This function is used to get the system prompt by index
 * @param index
 * @return {string}
 */
export const systemPrompt = (index: number): string => {
  //define register to add the stringifies schema into the system prompt
  Handlebars.registerHelper("schema", (value: string, fallback: string) => {
    return value || fallback;
  });

  //map the system prompt with the schema
  const prompts = getAgentConfiguration()?.systemPrompt.map(
    (template: string) =>
      Handlebars.compile(template)({
        schema: zodSchemaToDoc(modelSchema),
      }),
  );

  //return prompt index 0 if prompt don't exists
  return index <= prompts.length - 1 ? prompts[index] : prompts[0];
};

/**
 * User prompt
 * @description This function is used to get the user prompt from the configuration yaml by index
 * @param contextTexts
 * @param message
 * @param index
 * @return {string}
 */
export const userPrompt = (
  contextTexts: string,
  message: string,
  index: number,
): string => {
  //map the user prompt with contextTexts and message
  const prompts = getAgentConfiguration()?.userPrompt.map((template: string) =>
    Handlebars.compile(template)({ contextTexts, message }),
  );

  //return prompt index 0 if prompt don't exists
  return index <= prompts.length - 1 ? prompts[index] : prompts[0];
};
