/**
 * Abstract class for the embedding
 * @description This class is used to load the embedding
 * @abstract
 * @param model
 */
export abstract class EmbeddingLoaders {
    protected model: any;

    /**
     * Constructor
     * @description This constructor is used to initialize the embedding
     * @param model
     */
    protected constructor(model: any) {
        this.model = model;
    }

    /**
     * Get the embeddings interface
     * @description This method is used to get the embeddings interface
     * @return {any}
     */
    public abstract getEmbeddingsInterface(): any;
    
    /**
     * Embed a message
     * @description This method is used to embed a document
     * @return {any}
     */
    public abstract embedQuery(message: unknown): Promise<number[]>;

    /**
     * Embed a message
     * @description This method is used to embed multiple document
     * @return {any}
     */
    public abstract embedDocuments(message: unknown): Promise<number[][]>;
}