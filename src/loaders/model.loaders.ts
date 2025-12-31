import { BaseMemory } from "@langchain/core/memory";
import {Collection, Document as MongoDocument} from "mongodb";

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
  protected _memory?: BaseMemory;
  public _contextLength: number | undefined;

  /**
   * Constructor
   * @description This constructor is used to initialize the model
   * @param model
   */
  protected constructor(model: any) {
    this._model = model;
  }

  /**
   * model getter
   */
  get model(): any {
    return this._model;
  }

  /**
   * store getter
   */
  get store(): any {
    return this._store;
  }

  /**
   * contextLength getter
   */
  get contextLength(): number {
    return this._contextLength ?? 0;
  }

  /**
   * contextLength setter
   * @param value
   */
  set contextLength(value: number) {
    this._contextLength = value;
  }

  /**
   * memory getter
   */
  get memory(): BaseMemory | undefined {
    return this._memory;
  }

  /**
   * memory setter
   * @param value
   */
  set memory(value: any) {
    this._memory = value;
  }

  /**
   * Invoke the model
   * @description This method is used to invoke the model
   * @param message
   * @return {Promise<string>}
   */
  abstract invoke(message: unknown): Promise<string>;

  /**
   * call a chain with the model to keep the context
   * @description This method is used to call the model
   * @param message
   * @return {Promise<string>}
   */
  abstract call(message: unknown): Promise<string>;

  /**
   * Use the model as a RAG
   * @description This method is used to use the model as a RAG
   * @param message
   * @param systemPrompt
   * @param userPrompt
   * @param threadId
   * @param collection
   * @param prompt
   * @return {Promise<string>}
   */
  abstract useRAG(
    message: unknown,
    systemPrompt: number,
    userPrompt: number,
    threadId?: string,
    collection?: Collection<MongoDocument>,
    prompt?: string,
  ): Promise<string>;

  /**
   * Use the model as an Agent
   * @description This method is used to use the model as an Agent
   * @param message
   * @param systemPrompt
   * @param userPrompt
   * @param threadId
   * @param type
   * @return {Promise<string>}
   */
  abstract useAgent(
    message: unknown,
    systemPrompt: number,
    userPrompt: number,
    type?: unknown,
    threadId?: string,
  ): Promise<string | undefined>;
}
