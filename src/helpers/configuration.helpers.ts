import yaml from "js-yaml";
import fs from "node:fs";
import path from "path";
import { Logger } from "../libs/loggers/index.loggers.libs";

interface IConfiguration {
  summary: string[];
  systemPrompt: string[];
  schema: Record<string, any>[];
  userPrompt: string[];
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
    Logger.info({ message: "✅ agent.yaml found" });
  } else {
    Logger.warn({
      message: "❌ agent.yaml not found, using agent.sample.yaml by default",
    });
    configuration = yaml.load(
      fs.readFileSync(sample, "utf8"),
    ) as IConfiguration;
  }

  return configuration;
};
