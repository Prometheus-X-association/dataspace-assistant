import yaml from "js-yaml";
import fs from "node:fs";
import path from "path";
import { synthesisAgentPrompt } from "./prompt.helpers";

interface IConfiguration {
  summary: string[];
  systemPrompt: string[];
  agentPrompt: string[];
  prepareQueryPrompt: string[];
  interpretSearchPrompt: string[];
  chatbotSearchPrompt: string[];
  validateQueryPrompt: string[];
  summarizeMessagesPrompt: string[];
  generateUseCasePrompt: string[];
  schema: Record<string, any>[];
  userPrompt: string[];
  synthesisAgentPrompt: string[];
}

/**
 * @description read the configuration from the agent.yaml or agent.sample.yaml by default
 * @return IConfiguration
 */
export const getAgentConfiguration = (): IConfiguration => {
  let configuration: IConfiguration | undefined = undefined;
  const agent = path.join(process.cwd(), "src/configs/agent.yaml");
  const sample = path.join(process.cwd(), "src/configs/agent.sample.yaml");

  if (fs.existsSync(agent)) {
    configuration = yaml.load(fs.readFileSync(agent, "utf8")) as IConfiguration;
  } else {
    configuration = yaml.load(
      fs.readFileSync(sample, "utf8"),
    ) as IConfiguration;
  }

  return configuration;
};
