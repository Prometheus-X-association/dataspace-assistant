import { getAgentConfiguration } from "./configuration.helpers";
import Handlebars from "handlebars";
import { modelSchema, zodSchemaToDoc } from "../libs/models/models.libs";
import { GraphState } from "../loaders/configuration.loaders";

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

/**
 * Prepare query node system prompt
 * @description This function is used to get the prepare query system prompt from the configuration yaml by index or return a default prompt
 * @return {string}
 */
export const prepareQueryPrompt = (): string => {
  //check if prompt exists in yaml or default
  if (
    getAgentConfiguration()?.prepareQueryPrompt &&
    getAgentConfiguration()?.prepareQueryPrompt.length > 0
  ) {
    return getAgentConfiguration()?.prepareQueryPrompt[0];
  } else {
    return "You are an assistant that extracts a search query from user input. return only the search query";
  }
};

/**
 * interpret search node system prompt
 * @description This function is used to get the interpret search system prompt from the configuration yaml by index or return a default prompt
 * @return {string}
 */
export const interpretSearchPrompt = (): string => {
  //check if prompt exists in yaml or default
  if (
    getAgentConfiguration()?.interpretSearchPrompt &&
    getAgentConfiguration()?.interpretSearchPrompt.length > 0
  ) {
    return getAgentConfiguration()?.interpretSearchPrompt[0];
  } else {
    return "You are a product analyst. Summarize the web search results.";
  }
};

/**
 * chatbot search node system prompt
 * @description This function is used to get the chatbot search system prompt from the configuration yaml by index or defaul prompt
 * @return {string}
 */
export const chatbotSearchPrompt = (): string => {
  const defaultPrompt = `
    You are an assistant specialized in rewriting user-provided use cases
    When the user gives you a use case, you must:
    Rephrase it clearly and professionally in natural English.
    Integrate into your reformulation the requirement that the agent must find offers that best match this use case.
    The result should read like a concise and coherent rewritten use case that naturally includes this objective.
    Always end with "find the best offers that match my use case."`;

  //check if prompt exists in yaml or default
  if (
    getAgentConfiguration()?.chatbotSearchPrompt &&
    getAgentConfiguration()?.chatbotSearchPrompt.length > 0
  ) {
    return getAgentConfiguration()?.chatbotSearchPrompt[0];
  } else {
    return defaultPrompt;
  }
};

/**
 * validate query node system prompt
 * @description This function is used to get the validate query system prompt from the configuration yaml by index or return default prompt
 * @return {string}
 * @param state
 */
export const validateQueryPrompt = (state: typeof GraphState.State): string => {
  const latestSummary = state.messages.find(
    (element: any) => element.id === state?.latestSummary,
  );

  const summary =
    state?.latestSummary && latestSummary.id ? latestSummary.content : "none";

  const message = state.messages[state.messages?.length - 1].content;

  const defaultPrompt = `
            You are an assistant working as part of a **reporting agent system**.

            Your task is to evaluate whether the following **user request** is clear and detailed enough to allow generating a structured report.
            
            You need at least the name of a company to do a web search and a brief description is optional.

            Question to evaluate:
            {{message}}

            Latest summary:
            {{summary}}

            Respond **only in JSON**, in the **same language as the user's message**, following this exact format:

            {
              "is_valid": true/false,
              "suggestion": "If false, explain clearly what information is missing or what needs to be clarified, without mentioning the internal flow, web search, or system processes. Focus only on what the user should add or rephrase to make the request understandable and actionable."
            }

            ### Examples:

            #### Good (valid request)
            UserMessage: "I'm CEO of Crédit Agricole, how can I use the dataspace."
            JSON Output:
            {
              "is_valid": true,
              "suggestion": ""
            }

            #### Bad (needs clarification)
            UserMessage: "I want a report."
            JSON Output:
            {
              "is_valid": false,
              "suggestion": "Hi, to generate a report I need at least the name of your organization and a brief description."
            }

            ---

            Remember:
            - Do not mention the flow, web search, or system processes in the suggestion.
            - Only explain what information is missing or needs clarification.
            - Always detect the language of the user's message and respond in the same language.
        `;

  //check if prompt exists in yaml or default
  if (
    getAgentConfiguration()?.validateQueryPrompt &&
    getAgentConfiguration()?.validateQueryPrompt.length > 0
  ) {
    return Handlebars.compile(getAgentConfiguration()?.validateQueryPrompt[0])({
      summary,
      message,
    });
  } else {
    return Handlebars.compile(defaultPrompt)({ summary, message });
  }
};

/**
 * summarize message node system prompt
 * @description This function is used to get the summarize message system prompt from the configuration yaml by index
 * @return {string}
 */
export const summarizeMessagesPrompt = (): string => {
  //check if prompt exists in yaml or default
  if (
    getAgentConfiguration()?.summarizeMessagesPrompt &&
    getAgentConfiguration()?.summarizeMessagesPrompt.length > 0
  ) {
    return getAgentConfiguration()?.summarizeMessagesPrompt[0];
  } else {
    return "You are a summarization assistant. Summarize the following conversation to preserve essential context for a future step. Keep key goals, facts, and data needs. Remove greetings, filler, or redundant info.";
  }
};

/**
 * generate use case node system prompt
 * @description This function is used to get the prepare query system prompt from the configuration yaml by index
 * @return {string}
 * @param state
 */
export const generateUseCasePrompt = (
  state: typeof GraphState.State,
): string => {
  const knowledge = (state as any).knowledge.map(
    (element: { pageContent: any }) => element.pageContent + "\n\n",
  );

  const defaultPrompt = `You are a **senior product analyst specialized in data ecosystems, AI, and dataspaces**.  
         Your task is to create a **precise, actionable software use case** based on the provided **analysis and web findings**.  
         These findings come from **web searches previously interpreted and summarized by a Large Language Model (LLM)** — they contain synthesized insights, not raw data.
         
         ---
         ## Objective
         Generate a **concise JSON** describing a **real-world, dataspace-oriented software use case**.  
         Focus on identifying the **business value**, **technical context**, and **collaborative potential** of data sharing.
         
         ---
         ## Dataspace & AI Context
         - When the context involves **data, AI, or analytics**, **imagine how a dataspace** could simplify or enhance the use case.  
         - Show how a dataspace improves **data interoperability, governance, trust, and collaboration** between multiple organizations or systems.  
         - You may describe federated architectures, semantic data exchange, or secure data access as part of the dataspace benefit.
         
         ---
         ## Knowledge Base
         Use the following knowledge base as context and inspiration (it includes the interpreted web findings):
         {{knowledge}}
         
         ---
         ## Output Format
         Return **only** a valid, concise JSON object with this structure:
         {
           "use_case_title": "",
           "problem": "",
           "solution": "",
           "role_of_dataspace": "",
           "actors": [],
           "data_flow": "",
           "value": ""
         }`;

  //check if prompt exists in yaml or default
  if (
    getAgentConfiguration()?.generateUseCasePrompt &&
    getAgentConfiguration()?.generateUseCasePrompt.length > 0
  ) {
    return Handlebars.compile(
      getAgentConfiguration()?.generateUseCasePrompt[0],
    )({ knowledge });
  } else {
    return Handlebars.compile(defaultPrompt)({ knowledge });
  }
};
