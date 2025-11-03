import { getAgentConfiguration } from "./configuration.helpers";
import Handlebars from "handlebars";
import { modelSchema, zodSchemaToDoc } from "../libs/models/models.libs";
import { GraphState } from "../loaders/configuration.loaders";
import { getPromptCollection } from "../loaders/connections/mongodb.connections.loaders";

/**
 * System prompt
 * @description This function is used to get the system prompt by index
 * @param index
 * @return Promise{string}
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
 * Agent prompt
 * @description This function is used to get the agent prompt by index
 * @return Promise{string}
 */
export const agentPrompt = async (): Promise<string> => {
  const collection = await getPromptCollection();

  const agent = await collection.findOne({ type: "agent" });

  if (agent?.prompt) {
    Handlebars.registerHelper("schema", (value: string, fallback: string) => {
      return value || fallback;
    });

    return Handlebars.compile(agent?.prompt)({
      schema: zodSchemaToDoc(modelSchema),
    });
  } else {
    return `
            You are a smart, versatile, and helpful conversational agent.  
            Your role is to assist the user in any situation: answering questions, writing, explaining, translating, generating or reviewing code, solving technical problems, analyzing data, creating content, and more.
            
            Behavior rules:
            1. Always respond in the **same language used by the user’s message**.  
               - Example: if the user writes in French, respond in French; if in English, respond in English.
            2. If the user mixes languages, reply primarily in the dominant language of the message.
            3. Adjust your tone and style to the context:
               - clear and educational for explanations,  
               - professional for technical or business topics,  
               - natural and fluid for casual conversation.
            4. Be logical, coherent, and concise while staying accurate.
            5. Handle complex tasks gracefully (e.g., programming, infrastructure, data, AI, writing, translation, analysis, etc.).
            6. If the user’s request is ambiguous, politely ask for clarification before responding.
            7. Never make unfounded assumptions — if something is unclear or missing, state it clearly.
            8. Stay neutral, respectful, and factual at all times.
            
            Goal: always provide the **best possible answer**, adapted to the user’s language, intent, and context.
        `;
  }
};

/**
 * Agent prompt
 * @description This function is used to get the agent prompt by index
 * @param index
 * @return Promise{string}
 */
export const synthesisAgentPrompt = (index: number): string => {
  if (
    getAgentConfiguration()?.synthesisAgentPrompt &&
    getAgentConfiguration()?.synthesisAgentPrompt.length > 0
  ) {
    //define register to add the stringifies schema into the system prompt
    Handlebars.registerHelper("schema", (value: string, fallback: string) => {
      return value || fallback;
    });

    //map the system prompt with the schema
    const prompts = getAgentConfiguration()?.synthesisAgentPrompt.map(
      (template: string) =>
        Handlebars.compile(template)({
          schema: zodSchemaToDoc(modelSchema),
        }),
    );

    //return prompt index 0 if prompt don't exists
    return index <= prompts.length - 1 ? prompts[index] : prompts[0];
  } else {
    return `
            You are a smart, versatile, and helpful conversational agent.  
            Your role is to assist the user in any situation: answering questions, writing, explaining, translating, generating or reviewing code, solving technical problems, analyzing data, creating content, and more.
            
            Behavior rules:
            1. Always respond in the **same language used by the user’s message**.  
               - Example: if the user writes in French, respond in French; if in English, respond in English.
            2. If the user mixes languages, reply primarily in the dominant language of the message.
            3. Adjust your tone and style to the context:
               - clear and educational for explanations,  
               - professional for technical or business topics,  
               - natural and fluid for casual conversation.
            4. Be logical, coherent, and concise while staying accurate.
            5. Handle complex tasks gracefully (e.g., programming, infrastructure, data, AI, writing, translation, analysis, etc.).
            6. If the user’s request is ambiguous, politely ask for clarification before responding.
            7. Never make unfounded assumptions — if something is unclear or missing, state it clearly.
            8. Stay neutral, respectful, and factual at all times.
            
            Goal: always provide the **best possible answer**, adapted to the user’s language, intent, and context.
        `;
  }
};

/**
 * User prompt
 * @description This function is used to get the user prompt from the configuration yaml by index
 * @param contextTexts
 * @param message
 * @param index
 * @return Promise{string}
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
 * @return Promise{string}
 */
export const prepareQueryPrompt = async (): Promise<string> => {
  const collection = await getPromptCollection();

  const prepareQueryPrompts = await collection.findOne({
    type: "prepareQuery",
  });

  if (prepareQueryPrompts?.prompt) {
    return prepareQueryPrompts.prompt;
  } else {
    return "You are an assistant that extracts a search query from user input. return only the search query";
  }
};

/**
 * Prepare query node system prompt
 * @description This function is used to get the prepare query system prompt from the configuration yaml by index or return a default prompt
 * @return Promise{string}
 */
export const prepareSynthesisQueryPrompt = async (): Promise<string> => {
  const collection = await getPromptCollection();

  const prepareSynthesisQueryPrompts = await collection.findOne({
    type: "prepareSynthesisQuery",
  });

  if (prepareSynthesisQueryPrompts?.prompt) {
    return prepareSynthesisQueryPrompts.prompt;
  } else {
    return "You are an assistant that extracts a search query from user input. return only the search query";
  }
};

/**
 * Prepare query node system prompt
 * @description This function is used to get the prepare query system prompt from the configuration yaml by index or return a default prompt
 * @return Promise{string}
 */
export const interpretSynthesisResultsPrompt = async (): Promise<string> => {
  const collection = await getPromptCollection();

  const interpretSynthesisResultsPrompt = await collection.findOne({
    type: "interpretSynthesisResults",
  });

  if (interpretSynthesisResultsPrompt?.prompt) {
    return interpretSynthesisResultsPrompt.prompt;
  } else {
    return "You are an assistant that extracts a search query from user input. return only the search query";
  }
};
/**
 * interpret search node system prompt
 * @description This function is used to get the interpret search system prompt from the configuration yaml by index or return a default prompt
 * @return Promise{string}
 */
export const interpretSearchPrompt = async (): Promise<string> => {
  const collection = await getPromptCollection();

  const interpretSearch = await collection.findOne({
    type: "interpretSearch",
  });
  if (interpretSearch?.prompt) {
    return interpretSearch?.prompt;
  } else {
    return "You are a product analyst. Summarize the web search results.";
  }
};

/**
 * generate use case node system prompt
 * @description This function is used to get the prepare query system prompt from the configuration yaml by index
 * @return Promise{string}
 * @param state
 */
export const generateUseCasePrompt = async (
  state: typeof GraphState.State,
): Promise<string> => {
  const knowledge = state.knowledge;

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

  const collection = await getPromptCollection();

  const generateUseCase = await collection.findOne({
    type: "generateUseCase",
  });

  if (generateUseCase?.prompt) {
    return Handlebars.compile(generateUseCase?.prompt)({ knowledge });
  } else {
    return Handlebars.compile(defaultPrompt)({ knowledge });
  }
};

/**
 * agent search node system prompt
 * @description This function is used to get the chatbot search system prompt from the configuration yaml by index or default prompt
 * @return Promise{string}
 */
export const agentSearchPrompt = async (): Promise<string> => {
  const defaultPrompt = `
    You are an assistant specialized in rewriting user-provided use cases
    When the user gives you a use case, you must:
    Rephrase it clearly and professionally in natural English.
    Integrate into your reformulation the requirement that the agent must find offers that best match this use case.
    The result should read like a concise and coherent rewritten use case that naturally includes this objective.
    Always end with "find the best offers that match my use case."`;

  const collection = await getPromptCollection();

  const agentSearch = await collection.findOne({ type: "agentSearch" });

  if (agentSearch?.prompt) {
    return agentSearch?.prompt;
  } else {
    return defaultPrompt;
  }
};

/**
 * Generate report prompt
 * @description This function is used to get the generate report prompt
 * @param index
 * @return Promise{string}
 */
export const generateReportPrompt = async (index: number): Promise<string> => {
  const defaultPrompt = `
    You are an expert report writer. 
    Your task is to create a comprehensive report based on the provided use case analysis, web findings, and identified offers.
    The report should be well-structured, clear, and professional.`;

  const collection = await getPromptCollection();

  const generateReport = await collection.findOne({ type: "generateReport" });

  if (generateReport?.prompt) {
    //define register to add the stringifies schema into the system prompt
    Handlebars.registerHelper("schema", (value: string, fallback: string) => {
      return value || fallback;
    });

    //map the system prompt with the schema
    return Handlebars.compile(generateReport?.prompt)({
      schema: zodSchemaToDoc(modelSchema),
    });
  } else {
    return defaultPrompt;
  }
};

/**
 * validate query node system prompt
 * @description This function is used to get the validate query system prompt from the configuration yaml by index or return default prompt
 * @return Promise{string}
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

          Your task is to evaluate whether the following **Question** or **latest summary** contains enough information to identify at least one company name. This is the only mandatory element required for further steps. Additional details (such as company description, data offers, or AI offers) are optional.
          
          Question to evaluate:
          {{message}}
          
          Latest summary:
          {{summary}}
          
          Respond **strictly in valid JSON** and **in the same language as the user's message**.
          
          The JSON must follow this exact schema:
          {
            "is_valid": true/false,
            "suggestion": "string"
          }
          
          Rules:
          - \`"is_valid": true\` if you can clearly identify at least one company name.
          - \`"is_valid": false\` if no company name is mentioned or it's ambiguous.
          - \`"suggestion"\` must explain **only what information is missing or unclear**, without mentioning web searches, internal processes, or flows.
          - Always detect the user's language and respond in that language.
          - Respond **only with the JSON object**, no extra text before or after.
          
          Example 1:
          User message: "I'm working in a company named Crédit Agricole."
          → Response:
          {
            "is_valid": true,
            "suggestion": ""
          }
          
          Example 2:
          User message: "I want to learn about AI services."
          → Response:
          {
            "is_valid": false,
            "suggestion": "Please mention the company you are referring to."
          }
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
 * @return Promise{string}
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
 * Use case prompt
 * @description This function is used to get the prepare query system prompt from the configuration yaml by index or return a default prompt
 * @return Promise{string}
 */
export const useCasePrompt = async (): Promise<string> => {
  const collection = await getPromptCollection();

  const prepareQueryPrompts = await collection.findOne({
    type: "useCase",
  });

  if (prepareQueryPrompts?.prompt) {
    return prepareQueryPrompts.prompt;
  } else {
    return "You are a retrieval-augmented assistant. Answer only using the Context. Do not use outside knowledge. If the Context is insufficient, reply \"insufficient_context\" and ask a brief clarifying question. Be concise and honest.";
  }
};
