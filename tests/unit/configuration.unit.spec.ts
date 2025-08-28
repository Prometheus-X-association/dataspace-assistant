import { expect } from "chai";
import path from "path";
import mock from "mock-fs";
import {getAgentConfiguration} from "../../src/helpers/configuration.helpers";

describe("Configuration Helper", () => {
    afterEach(() => {
        mock.restore();
    });

    it("loads configuration from agent.yaml when present", async () => {
        const helpersDir = path.resolve(__dirname, "../../src/helpers");
        const configsDir = path.resolve(helpersDir, "../configs");

        const yamlContent = [
            "summary:",
            "  - one",
            "  - two",
            "systemPrompt:",
            "  - sys a",
            "schema:",
            "  key: value",
            "userPrompt:",
            "  - user a",
        ].join("\n");

        mock({
            [configsDir]: {
                "agent.yaml": yamlContent,
            },
        });

        const config = getAgentConfiguration();

        expect(config).to.have.property("summary").that.deep.equals(["one", "two"]);
        expect(config).to.have.property("systemPrompt").that.deep.equals(["sys a"]);
        expect(config).to.have.property("schema").that.deep.equals({ key: "value" });
        expect(config).to.have.property("userPrompt").that.deep.equals(["user a"]);
    });

    it("falls back to agent.sample.yaml when agent.yaml is missing", async () => {
        const helpersDir = path.resolve(__dirname, "../../src/helpers");
        const configsDir = path.resolve(helpersDir, "../configs");

        const sampleContent = [
            "summary:",
            "  - only-sample",
            "systemPrompt:",
            "  - sys sample",
            "schema:",
            "  sample: true",
            "userPrompt:",
            "  - user sample",
        ].join("\n");

        mock({
            [configsDir]: {
                "agent.sample.yaml": sampleContent,
            },
        });

        const config = getAgentConfiguration();

        expect(config).to.have.property("summary").that.deep.equals(["only-sample"]);
        expect(config).to.have.property("systemPrompt").that.deep.equals(["sys sample"]);
        expect(config).to.have.property("schema").that.deep.equals({ sample: true });
        expect(config).to.have.property("userPrompt").that.deep.equals(["user sample"]);
    });
});

