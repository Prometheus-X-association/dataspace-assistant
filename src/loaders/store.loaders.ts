import type { Collection, Document as MongoDocument } from "mongodb";
import { EmbeddingLoaders } from "./embedding.loaders";
import { EmbeddingSingletons } from "../singletons/embedding.singletons";

/**
 * Abstract class for the Store
 * manage the connexion with the collection and allow to retrieve the top docs by retrieve or similarity search
 * @abstract
 * @param collection
 * @description This class is used to load the store
 */
export abstract class StoreLoaders {
  protected _collection: Collection<MongoDocument>;
  private _topDocs: any;
  private _embeddings: EmbeddingLoaders;
  private _docs: { _id: any; pageContent: string }[] = [];
  private _chunks: any[] = [];

  protected constructor(collection: Collection<MongoDocument>) {
    this._collection = collection;
    this._embeddings = EmbeddingSingletons.get();
  }

  /**
   * collection getter
   */
  get collection(): Collection<MongoDocument> {
    return this._collection;
  }

  /**
   * topDocs getter
   */
  get topDocs(): any {
    return this._topDocs;
  }

  /**
   * topDocs setter
   * @param value
   */
  set topDocs(value: any) {
    this._topDocs = value;
  }

  /**
   * docs getter
   */
  get docs(): any {
    return this._docs;
  }

  /**
   * docs setter
   * @param value
   */
  set docs(value: { _id: any; pageContent: string }[]) {
    this._docs = value;
  }

  /**
   * chunks getter
   */
  get chunks(): any {
    return this._chunks;
  }

  /**
   * chunks setter
   * @param value
   */
  set chunks(value: any[]) {
    this._chunks = value;
  }

  /**
   * embeddings getter
   */
  get embeddings(): any {
    return this._embeddings;
  }

  /**
   * embeddings setter
   * @param value
   */
  set embeddings(value: EmbeddingLoaders) {
    this._embeddings = value;
  }

  /**
   * Prepare the data
   * @description This method is used to prepare the data
   * @abstract
   * @param preparePayload
   * @param preparePayload.sourceConnection
   * @param preparePayload.sourceCollection
   * @param preparePayload.summary
   * @return {Promise<number>}
   */
  abstract prepare(preparePayload: {
    sourceConnection: string
    sourceCollection: string
    summary: string
  }): Promise<number>;

  /**
   * Store the data
   * @description This method is used to store the data
   * @abstract
   * @param storePayload
   * @param storePayload.destConnection
   * @param storePayload.destCollection
   * @return {Promise<void>}
   */
  abstract store(storePayload: {destConnection: string, destCollection: string}): Promise<void>;

  /**
   * Prepare a file
   * @description This method is used to prepare and chunk a file before embedding it
   * @abstract
   * @return {Promise<void>}
   */
  abstract prepareFile(file: any, metadata?: object, summary?: string): Promise<void>;

  /**
   * Store a file
   * @description This method is used to embed and store a file
   * @abstract
   * @return {Promise<void>}
   */
  abstract storeFile(name: string): Promise<void>;

  /**
   * Store a chunked report
   * @description
   * @abstract
   * @return {Promise<void>}
   */
  abstract storeReport(
    reportId: string,
    chunks: string[],
    threadId?: string,
  ): Promise<void>;

  /**
   * Ask report
   * @description
   * @abstract
   * @return {Promise<void>}
   */
  abstract askReport(reportId: string): Promise<unknown>;

  /**
   * Get the retriever result
   * @description This method is used to get the retriever result
   * @abstract
   * @return {Promise<any>}
   */
  abstract getRetrieverResult(
    message: string,
    collection?: Collection<MongoDocument>,
  ): Promise<object[] | string[]>;

  /**
   * Get the similarity search
   * @description This method is used to get the similarity search
   * @abstract
   * @return {Promise<any>}
   */
  abstract getSimilaritySearch(message: string): Promise<object[] | string[]>;

  /**
   * Get all documents
   * @description This method is used to get all documents of collection
   * @abstract
   * @return {Promise<any>}
   */
  abstract getCollectionDocuments(
    collection: Collection<MongoDocument>,
  ): Promise<object[] | string[]>;
}
