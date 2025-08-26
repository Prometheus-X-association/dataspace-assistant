import { ProgressBarHelpers } from "../../helpers/progress-bar.helpers";
import { MongoDBAtlasVectorSearch } from "@langchain/mongodb";
import { Collection, Document } from "mongodb";
import { StoreLoaders } from "../store.loaders";
import { EmbeddingSingletons } from "../../singletons/embedding.singletons";
import { buildSummary } from "../../helpers/summary.helpers";
import {modelSchema} from "../../libs/models/models.libs";
import {LoggersLibs as Logger} from "../../libs/loggers/loggers.libs";

/**
 * Mongo Atlas Stores Loaders Class
 * @extends StoreLoaders
 * @method prepare
 * @method store
 * @method getRetrieverResult
 * @method getSimilaritySearch
 * @description This class is used to load the Mongo Atlas stores
 */
export class MongoatlasStoresLoaders extends StoreLoaders {
    /**
     * Constructor
     * @description This constructor is used to initialize the Mongo Atlas stores
     * @param collection
     * @param vectorCollection
     */
    constructor(collection: Collection<Document>, vectorCollection?: Collection<Document>) {
        super(collection, vectorCollection);
    }

    /**
     * Prepare the data
     * @description This method is used to prepare the data from the COLLECTION
     * @return {Promise<number>}
     */
    public async prepare(): Promise<number>{
        try{
            const rawDocs = await this.collection.find().toArray();
            this.embeddings = EmbeddingSingletons.get();

            for (let i = 0; i < rawDocs.length; i++) {
                const doc = rawDocs[i];
                const text = buildSummary(doc as unknown as typeof modelSchema);

                this.docs.push({
                    _id: doc._id,
                    pageContent: text,
                    metadata: {
                        ...doc
                    }
                });
            }

            return rawDocs.length
        } catch(error){
            console.error(error);
            throw error;
        }
    }

    /**
     * Store the data
     * @description This method is used to store the data
     */
    public async store() {
        try {
            const totalBatches = Math.ceil(this.docs.length / 100);

            Logger.debug({ message: `▶️ Import starting in collection ${this.vectorCollection?.collectionName || this.collection.collectionName}...` });

            const updateDocProgressBar = new ProgressBarHelpers(
                "Update MongoAtlas Embedding",
                totalBatches
            );

            for (let i = 0; i < this.docs.length; i += 100) {
                const batch = this.docs.slice(i, i + 100);

                const vectors = await this.embeddings.embedDocuments(
                    batch.map((doc: { pageContent: any; }) => doc.pageContent)
                );

                if(this.vectorCollection){
                    const bulkOps = batch.map((doc: { _id: any; pageContent: string; metadata: object; }, idx: string | number) => ({
                        updateOne: {
                            filter: { _id: doc._id },
                            update: { $set: { embedding: vectors[idx], pageContent: doc.pageContent , ...doc.metadata } },
                            upsert: true,
                        },
                    }));
                    await this.vectorCollection.bulkWrite(bulkOps);
                } else {
                    const bulkOps = batch.map((doc: { _id: any; pageContent: string; metadata: object; }, idx: string | number) => ({
                        updateOne: {
                            filter: { _id: doc._id },
                            update: { $set: { embedding: vectors[idx], pageContent: doc.pageContent } },
                            upsert: true,
                        },
                    }));
                    await this.collection.bulkWrite(bulkOps);
                }

                updateDocProgressBar.update();
            }

            updateDocProgressBar.stop();
            Logger.info({ message: "✅ Import finished !" });
        } catch (error) {
            Logger.error({ message: "⛔ Import failed" });
            console.error(error);
            throw error;
        }
    }

    /**
     * Get the retriever result
     * @description This method is used to get the retriever result
     * @param message
     * @return {Promise<any>}
     */
    public async getRetrieverResult(message: string): Promise<any> {
        try {
            const embeddings = EmbeddingSingletons.get();

            const vectorStore = new MongoDBAtlasVectorSearch(
                embeddings.getEmbeddingsInterface(),
                {
                    collection: this.vectorCollection || this.collection,
                    indexName: process.env.EMBEDDING_INDEX_NAME || "embedding",
                    textKey: "pageContent",
                    embeddingKey: "embedding",
                }
            );

            const retriever = vectorStore.asRetriever();

            this.topDocs = await retriever.invoke(message);

            if (this.topDocs.length === 0) return '';

            return this.topDocs
                .map((doc: { pageContent: any; }) => doc.pageContent)
        } catch (error) {
            Logger.error({ message: "⛔ Retrieving failed" });
            console.error(error);
            throw error;
        }
    }

    /**
     * Get the similarity search
     * @description This method is used to get the similarity search
     * @param message
     * @return {Promise<any>}
     */
    public async getSimilaritySearch(message: string): Promise<any> {
        try {
            Logger.log({ message: "Connecting to MongoDB Atlas Vector Search..." });

            const embeddings = EmbeddingSingletons.get();

            const vectorStore = new MongoDBAtlasVectorSearch(
                embeddings.getEmbeddingsInterface(),
                {
                    collection: this.vectorCollection || this.collection,
                    indexName: "embedding",
                    textKey: "pageContent",
                    embeddingKey: "embedding",
                }
            );

            const k = 4;

            this.topDocs = await vectorStore.similaritySearch(message, k);

            return this.topDocs
                .map((doc: { metadata: unknown; }) => buildSummary(doc.metadata))
        } catch (error) {
            Logger.error({ message: "⛔ Retrieving failed" });
            console.error(error);
            throw error;
        }
    }
}
