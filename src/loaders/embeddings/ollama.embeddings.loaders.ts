import {OllamaEmbeddings} from "@langchain/ollama";
import {EmbeddingLoaders} from "../embedding.loaders";

/**
 * OllamaEmbeddingsLoaders
 * @description This class is used to load the Ollama embeddings Model
 * @extends EmbeddingLoaders
 */
export class OllamaEmbeddingsLoaders extends EmbeddingLoaders{
    /**
     * Constructor
     * @description This constructor is used to initialize the Ollama embeddings model
     */
    constructor() {
        super(new OllamaEmbeddings({
            baseUrl: process.env.EMBEDDING_URL,
            model: process.env.EMBEDDING_MODEL,
        }));
    }

    /**
     * Embed query
     * @description This method is used to embed the query
     * @param message
     * @return {Promise<number[]>}
     */
    public async embedQuery(message: string): Promise<number[]>{
        return this.model?.embedQuery(message);
    }

    /**
     * Embed documents
     * @description This method is used to embed the documents
     * @param message
     * @return {Promise<number[][]>}
     */
    public async embedDocuments(message: string[]): Promise<number[][]>{
        return this.model?.embedDocuments(message);
    }

    /**
     * Get embeddings interface
     * @description This method is used to get the embeddings interface
     * @return {Embeddings}
     */
    public getEmbeddingsInterface(){
        return this.model;
    }
}
