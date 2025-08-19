/**
 * Abstract class for the Model
 * Allow to use the model as RAG or Agent
 * @abstract
 * @param model
 * @description This class is used to load the model
 */
export abstract class ModelLoaders {
    protected _model: any;
    protected _store: any;
    public _contextLength: number | undefined;

    /**
     * Constructor
     * @description This constructor is used to initialize the model
     * @param model
     */
    protected constructor(model: any) {
        this._model = model;
    }

    get model(): any{
        return this._model;
    }

    get store(): any{
        return this._store;
    }

    get contextLength(): number{
        return this._contextLength ?? 0;
    }

    set contextLength(value: number){
        this._contextLength = value;
    }

    /**
     * Invoke the model
     * @description This method is used to invoke the model
     * @param message
     * @return {Promise<string>}
     */
    abstract invoke(message: unknown): Promise<string>;

    /**
     * Use the model as a RAG
     * @description This method is used to use the model as a RAG
     * @param message
     * @param systemPrompt
     * @param userPrompt
     * @return {Promise<string>}
     */
    abstract useRAG(message: unknown, systemPrompt: number, userPrompt: number): Promise<string>;

    /**
     * Use the model as an Agent
     * @description This method is used to use the model as an Agent
     * @param message
     * @param systemPrompt
     * @param userPrompt
     * @return {Promise<string>}
     */
    abstract useAgent(message: unknown, systemPrompt: number, userPrompt: number,  threadId?: string): Promise<string | undefined>;
}