import { LoggersLibs as Logger } from "../libs/loggers/loggers.libs";
import { OllamaModelsLoaders } from "../loaders/models/ollama.models.loaders";
import { OpenaiModelsLoaders } from "../loaders/models/openai.models.loaders";
import { ModelLoaders } from "../loaders/model.loaders";
import { MistralModelsLoaders } from "../loaders/models/mistral.models.loaders";
import { LocalModelsLoaders } from "../loaders/models/local.models.loaders";

/**
 * Modelsingleton
 * @description This singleton is used to create an instance of the model
 */
export class ModelSingletons {
  public static instance: ModelLoaders;

  /**
   * Initialize
   * @description This method is used to initialize the model
   * @return {ModelLoaders}
   */
  static init(): ModelLoaders {
    if (!this.instance) {
      switch (process.env.MODEL) {
        case "llama3.1":
        case "llama3.2":
        case "gpt-oss":
        case "deepseek-r1":
        case "gemma3":
        case "qwen3":
        case "mistral": {
          Logger.debug({
            message: `Using OllamaModelsLoaders with model ${process.env.MODEL}👾`,
          });
          this.instance = new OllamaModelsLoaders();
          break;
        }
        case "gpt-4o-mini":
        case "gpt-4o":
        case "gpt-4-turbo":
        case "gpt-3.5-turbo": {
          Logger.debug({
            message: `Using OpenaiModelsLoaders with model ${process.env.MODEL}👾`,
          });
          this.instance = new OpenaiModelsLoaders();
          break;
        }
        case "ministral-8b-latest":
        case "ministral-3b-latest":
        case "magistral-medium-latest":
        case "magistral-small-latest":
        case "mistral-medium-latest":
        case "mistral-small-latest":
        case "mistral-large-latest": {
          Logger.debug({
            message: `Using MistralModelsLoaders with model ${process.env.MODEL}👾`,
          });
          this.instance = new MistralModelsLoaders();
          break;
        }
        default:
          if (process.env.MODEL?.toLowerCase().includes("gguf")) {
            Logger.debug({
              message: `Using LocalModelsLoaders with model ${process.env.MODEL} 👾`,
            });
            this.instance = new LocalModelsLoaders();
          } else {
            throw new Error(`Unknown model: ${process.env.MODEL}`);
          }
      }
    }
    return this.instance;
  }

  /**
   * Get instance
   * @description This method is used to get the instance of the model
   * @return {ModelLoaders}
   */
  static get(): ModelLoaders {
    if (!this.instance) {
      throw new Error("ModelSingleton not initialized. Call init() first.");
    }
    return this.instance;
  }
}
