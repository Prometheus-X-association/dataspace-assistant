import { expect } from "chai";
import mock from "mock-fs";
import { getAgentConfiguration } from "../../src/helpers/configuration.helpers";
import sinon from "sinon";
import fs from "node:fs";

describe("Configuration Helper", () => {
  let existsSyncStub: sinon.SinonStub;
  let readFileSyncStub: sinon.SinonStub;

  before(() => {
    existsSyncStub = sinon.stub(fs, "existsSync");
    readFileSyncStub = sinon.stub(fs, "readFileSync");
  });

  after(() => {
    sinon.restore();
    mock.restore();
  });

  it("loads configuration from agent.yaml when present", async () => {
    existsSyncStub.withArgs(sinon.match(/agent\.yaml$/)).returns(true);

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

    readFileSyncStub.withArgs(sinon.match(/agent\.yaml$/)).returns(yamlContent);

    const config = getAgentConfiguration();

    expect(config).to.have.property("summary").that.deep.equals(["one", "two"]);
    expect(config).to.have.property("systemPrompt").that.deep.equals(["sys a"]);
    expect(config)
      .to.have.property("schema")
      .that.deep.equals({ key: "value" });
    expect(config).to.have.property("userPrompt").that.deep.equals(["user a"]);
  });

  it("falls back to agent.sample.yaml when agent.yaml is missing", async () => {
    existsSyncStub.withArgs(sinon.match(/agent\.yaml$/)).returns(false);
    existsSyncStub.withArgs(sinon.match(/agent\.sample\.yaml$/)).returns(true);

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

    readFileSyncStub
      .withArgs(sinon.match(/agent\.sample\.yaml$/))
      .returns(sampleContent);

    const config = getAgentConfiguration();

    expect(config)
      .to.have.property("summary")
      .that.deep.equals(["only-sample"]);
    expect(config)
      .to.have.property("systemPrompt")
      .that.deep.equals(["sys sample"]);
    expect(config)
      .to.have.property("schema")
      .that.deep.equals({ sample: true });
    expect(config)
      .to.have.property("userPrompt")
      .that.deep.equals(["user sample"]);
  });
});
