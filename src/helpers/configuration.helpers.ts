import yaml from "js-yaml";
import fs from "node:fs";
import path from "path";

interface IConfiguration {
    summary: string[],
    systemPrompt: string[],
    schema: any,
    userPrompt: string[],
}

/**
 * @description read the configuration from the agent.yaml or agent.sample.yaml by default
 * @return IConfiguration
 */
export const getAgentConfiguration = (): IConfiguration =>{
    let configuration: IConfiguration;

    try {
        configuration = yaml.load(fs.readFileSync(path.join(__dirname, "../configs/agent.yaml"), "utf8")) as any;
    } catch(error){
        configuration = yaml.load(fs.readFileSync(path.join(__dirname, "../configs/agent.sample.yaml"), "utf8")) as any;
    }

    return configuration;
}