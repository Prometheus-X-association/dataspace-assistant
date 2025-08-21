import {ProgressBarHelpers} from "../../helpers/progress-bar.helpers";
import {Logger} from "../../libs/loggers";
import {QdrantVectorStore} from "@langchain/qdrant";
import {Collection, Document} from "mongodb";
import {StoreLoaders} from "../strore.loaders";
import {EmbeddingFactory} from "../../factory/embedding.factory";
import {buildSummary} from "../../helpers/offer.summary.helper";
import {IOffer} from "../../libs/models/offer.models.libs";

/**
 * QdrantStoresLoaders
 * @description This class is used to load the Qdrant stores
 * @extends StoreLoaders
 * @param collection
 */
export class QdrantStoresLoaders extends StoreLoaders {
    /**
     * Constructor
     * @description This constructor is used to initialize the Qdrant stores
     * @param collection
     * @param vectorCollection
     */
    constructor(collection: Collection<Document>, vectorCollection?: Collection<Document>) {
        super(collection, vectorCollection);
    }

    /**
     * Prepare the data
     * @description This method is used to prepare the data
     * @return {Promise<number>}
     */
    public async prepare(): Promise<number> {
        try{
            const rawDocs = await this.collection.find().toArray();
            this.embeddings = EmbeddingFactory.get();

            for (let i = 0; i < rawDocs.length; i++) {
                const doc = rawDocs[i];
                const text = buildSummary(doc as IOffer);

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
    public async store(){
        try{
            const embeddings = EmbeddingFactory.get();

            const BATCH_SIZE = 100;
            const totalBatches = Math.ceil(this.docs.length / BATCH_SIZE);

            Logger.debug({message: "▶️ Import starting..."});

            // Barre de progression
            const updateDocProgressBar = new ProgressBarHelpers("Update Qdrant Embedding", totalBatches);

            for (let i = 0; i < this.docs.length; i += BATCH_SIZE) {
                const batch = this.docs.slice(i, i + BATCH_SIZE);

                // embedding
                const embeddedDocs = await Promise.all(
                    batch.map(async (doc: { pageContent: any; metadata: any; }) => {
                        const vector = await embeddings.embedQuery(doc.pageContent);
                        return {
                            pageContent: doc.pageContent,
                            metadata: doc.metadata,
                            embedding: vector
                        };
                    })
                );

                //To Qdrant
                await QdrantVectorStore.fromDocuments(
                    embeddedDocs,
                    embeddings.getEmbeddingsInterface(),
                    {
                        url: process.env.QDRANT_URI,
                        collectionName: process.env.QDRANT_COLLECTION,
                    }
                );

                updateDocProgressBar.update();
            }

            updateDocProgressBar.stop();

            Logger.info({message: "✅ Import finished !"});
        } catch (error) {
            Logger.error({message: "⛔ Import failed"});
            console.error(error)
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
        try{
            Logger.debug({ message: "Connecting to Qdrant..." });

            const embeddings = EmbeddingFactory.get();

            const vectorStore = new QdrantVectorStore(embeddings.getEmbeddingsInterface(), {
                url: process.env.QDRANT_URI,
                collectionName: process.env.QDRANT_COLLECTION
            });

            const k = 5;

            this.topDocs = await vectorStore.similaritySearch(message, k);

            return this.topDocs
                .map((doc: { metadata: unknown; }) => buildSummary(doc.metadata as unknown as IOffer))
        } catch(error){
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
        try{
            const embeddings = EmbeddingFactory.get();

            const vectorStore = new QdrantVectorStore(embeddings.getEmbeddingsInterface(), {
                url: process.env.QDRANT_URI,
                collectionName: process.env.QDRANT_COLLECTION
            });

            const retriever = vectorStore.asRetriever();

            this.topDocs = await retriever.invoke(message);

            if (this.topDocs.length === 0) return '';

            return this.topDocs
                .map((doc: { pageContent: any; }) => doc.pageContent)
        } catch(error){
            console.error(error);
            throw error;
        }
    }
}
