import { Logger } from "../libs/loggers";
import {OllamaEmbeddingsLoaders} from "../loaders/embeddings/ollama.embeddings.loaders";
import {EmbeddingLoaders} from "../loaders/embedding.loaders";
import {MistralEmbeddingsLoaders} from "../loaders/embeddings/mistral.embeddings.loaders";

/**
 * EmbeddingFactory
 * @description This factory is used to create an instance of the embedding model
 */
export class EmbeddingFactory {
    private static instance: EmbeddingLoaders;

    /**
     * Initialize
     * @description This method is used to initialize the embedding model
     * @return {EmbeddingLoaders}
     */
    static init(): EmbeddingLoaders {
        if (!this.instance) {
            switch(process.env.EMBEDDING_MODEL){
                case 'mxbai-embed-large': case 'nomic-embed-text': {
                    Logger.debug({ message: `Using OllamaEmbeddingsLoaders with model ${process.env.EMBEDDING_MODEL}👨🏻‍💻` })
                    this.instance = new OllamaEmbeddingsLoaders();
                    break;
                }
                case 'mistral-embed': {
                    Logger.debug({ message: `Using MistralEmbeddingsLoaders with model ${process.env.EMBEDDING_MODEL}👨🏻‍💻` })
                    this.instance = new MistralEmbeddingsLoaders();
                    break;
                }
                default: {
                    Logger.debug({ message: `Using empty EmbeddingLoaders` })
                    this.instance = new OllamaEmbeddingsLoaders();
                }
            }

        }
        return this.instance;
    }

    /**
     * Get instance
     * @description This method is used to get the instance of the embedding model
     * @return {EmbeddingLoaders}
     */
    static get(): EmbeddingLoaders {
        if (!this.instance) {
            throw new Error("EmbeddingFactory not initialized. Call init() first.");
        }
        return this.instance;
    }
}