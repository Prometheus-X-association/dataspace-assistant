import type { Collection, Document as MongoDocument } from "mongodb";
import {EmbeddingLoaders} from "./embedding.loaders";
import {EmbeddingSingletons} from "../singletons/embedding.singletons";

type ChunkType = {
    data: any,
    size: number,
}

/**
 * Abstract class for the Store
 * manage the connexion with the collection and allow to retrieve the top docs by retrieve or similarity search
 * @abstract
 * @param collection
 * @description This class is used to load the store
 */
export abstract class StoreLoaders {
    protected _collection: Collection<MongoDocument>;
    protected _vectorCollection: Collection<MongoDocument> | undefined;
    private _topDocs: any;
    private _embeddings: EmbeddingLoaders;
    private _docs: { _id: any; pageContent: string }[] = [];
    private _chunks: any[] = [];

    protected constructor(collection: Collection<MongoDocument>, vectorCollection?: Collection<MongoDocument>) {
        this._collection = collection;
        this._vectorCollection = vectorCollection;
        this._embeddings = EmbeddingSingletons.get();
    }

    /**
     * collection getter
     */
    get collection(): Collection<MongoDocument> {
        return this._collection;
    }

    /**
     * vectorCollection getter
     */
    get vectorCollection(): Collection<MongoDocument> | undefined {
        return this._vectorCollection;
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
    set topDocs(value: any){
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
    set docs(value: { _id: any; pageContent: string }[]){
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
    set chunks(value: any[]){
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
    set embeddings(value: EmbeddingLoaders){
        this._embeddings = value;
    }

    /**
     * Prepare the data
     * @description This method is used to prepare the data
     * @abstract
     * @return {Promise<number>}
     */
    abstract prepare(): Promise<number>;

    /**
     * Store the data
     * @description This method is used to store the data
     * @abstract
     * @return {Promise<void>}
     */
    abstract store(): Promise<void>;

    /**
     * Prepare a file
     * @description This method is used to prepare and chunk a file before embedding it
     * @abstract
     * @return {Promise<void>}
     */
    abstract prepareFile(file: any, metadata?: any): Promise<void>;

    /**
     * Store a file
     * @description This method is used to embed and store a file
     * @abstract
     * @return {Promise<void>}
     */
    abstract storeFile(): Promise<void>;

    /**
     * Store a chunked report
     * @description
     * @abstract
     * @return {Promise<void>}
     */
    abstract storeReport(reportId: string, chunks: string[]): Promise<void>;

    /**
     * Ask report
     * @description
     * @abstract
     * @return {Promise<void>}
     */
    abstract askReport(reportId: string): Promise<any>;

    /**
     * Get the retriever result
     * @description This method is used to get the retriever result
     * @abstract
     * @return {Promise<any>}
     */
    abstract getRetrieverResult(message: string): Promise<any>;

    /**
     * Get the similarity search
     * @description This method is used to get the similarity search
     * @abstract
     * @return {Promise<any>}
     */
    abstract getSimilaritySearch(message: string): Promise<any>;
}