import {OllamaEmbeddings} from "@langchain/ollama";
import {EmbeddingLoaders} from "../embedding.loaders";
import {Embeddings} from "@langchain/core/embeddings";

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
        try{
            return this.model?.embedQuery(message);
        } catch(error){
            console.error(error);
            throw error;
        }
    }

    /**
     * Embed documents
     * @description This method is used to embed the documents
     * @param message
     * @return {Promise<number[][]>}
     */
    public async embedDocuments(message: string[]): Promise<number[][]>{
        try{
            return this.model?.embedDocuments(message);
        } catch(error){
            console.error(error);
            throw error;
        }
    }

    /**
     * Get embeddings interface
     * @description This method is used to get the embeddings interface
     * @return {Embeddings}
     */
    public getEmbeddingsInterface(): Embeddings{
        return this.model;
    }
}
