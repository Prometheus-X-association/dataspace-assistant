import { Collection, Document } from "mongodb";
import {LoggersLibs as Logger} from "../libs/loggers/loggers.libs";
import {StoreLoaders} from "../loaders/store.loaders";
import {MongoatlasStoresLoaders} from "../loaders/stores/mongoatlas.stores.loaders";
import {QdrantStoresLoaders} from "../loaders/stores/qdrant.stores.loaders";

/**
 * Storesingleton
 * @description This singleton is used to create an instance of the store
 */
export class StoreSingletons {
    private static instance: StoreLoaders;

    /**
     * Initialize
     * @description This method is used to initialize the store
     * @param collection
     * @param vectorCollection
     * @return {StoreLoaders}
     */
    static init(collection: Collection<Document>, vectorCollection?: Collection<Document>): StoreLoaders {
        if (!this.instance) {
            switch (process.env.STORE) {
                case "mongoatlas":
                    Logger.debug({ message: `Using MongoDBAtlas Store🛢` });
                    this.instance = new MongoatlasStoresLoaders(collection, vectorCollection);
                    break;
                case "qdrant":
                    Logger.debug({ message: `Using Qdrant Store🛢` });
                    this.instance = new QdrantStoresLoaders(collection, vectorCollection);
                    break;
                default:
                    throw new Error(`Unknown store type: ${process.env.STORE}`);
            }
        }
        return this.instance;
    }

    /**
     * Get instance
     * @description This method is used to get the instance of the store
     * @return {StoreLoaders}
     */
    static get(): StoreLoaders {
        if (!this.instance) {
            throw new Error("StoreSingleton not initialized. Call init() first.");
        }
        return this.instance;
    }
}