import yaml from "js-yaml";
import fs from "node:fs";
import path from "path";

export const getAgentConfiguration = () => {
    let configuration: { summary: string[], systemPrompt: string[], schema: any,  userPrompt: string[], };

    try {
        configuration = yaml.load(fs.readFileSync(path.join(__dirname, "../config/agent.yaml"), "utf8")) as any;
    } catch(error){
        configuration = yaml.load(fs.readFileSync(path.join(__dirname, "../config/agent.sample.yaml"), "utf8")) as any;
    }

    return configuration;
}