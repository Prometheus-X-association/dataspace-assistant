import {ProgressBarHelpers} from "../../helpers/progress-bar.helpers";
import {Logger} from "../../libs/loggers";
import {QdrantVectorStore} from "@langchain/qdrant";
import {Collection, Document} from "mongodb";
import {StoreLoaders} from "../strore.loaders";
import {EmbeddingFactory} from "../../factory/embedding.factory";
import {truncate} from "../../helpers/truncate.helpers";
import {tool} from "@langchain/core/tools";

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
     */
    constructor(collection: Collection<Document>) {
        super(collection);
    }

    /**
     * Prepare the data
     * @description This method is used to prepare the data
     * @return {Promise<number>}
     */
    public async prepare(): Promise<number> {
        const rawDocs = await this.collection.find().toArray();
        this.embeddings = EmbeddingFactory.get();

        for (let i = 0; i < rawDocs.length; i++) {
            const doc = rawDocs[i];
            const text = [
                `Offer:`,
                `name: ${doc.name}`,
                `description: ${truncate(doc.description || "", 500)}`,
                `category: ${doc.category}`,
                `domain: ${doc.domain}`,
                `pricing: ${doc.pricing}`,
                `marketplace: ${doc.marketplace}`,
                `marketplaceUrl: ${doc.marketplaceUrl}`,
                `url: ${doc.url}`,
                `provider: ${doc.provider}`,
                `pricing: ${doc.pricing}`,
                `termsOfUse: ${doc.termsOfUse}`,
                `type: ${doc.type}`
            ].join(" - ");

            this.docs.push({
                _id: doc._id,
                pageContent: text,
                metadata: {
                    ...doc
                }
            });
        }

        return rawDocs.length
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

                // Générer les embeddings en parallèle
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

                // Envoyer vers Qdrant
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
        } catch (err) {
            Logger.error({message: "⛔ Import failed"});
            console.error(err)
        }
    }

    /**
     * Get the similarity search
     * @description This method is used to get the similarity search
     * @param message
     * @return {Promise<any>}
     */
    public async getSimilaritySearch(message: string): Promise<any> {
        Logger.debug({ message: "Connecting to Qdrant..." });

        const embeddings = EmbeddingFactory.get();

        const vectorStore = new QdrantVectorStore(embeddings.getEmbeddingsInterface(), {
            url: process.env.QDRANT_URI,
            collectionName: process.env.QDRANT_COLLECTION
        });

        Logger.debug({ message: "Qdrant vector search..." });
        // Recherche des k documents les plus proches
        const k = 4;

        const topDocs = await vectorStore.similaritySearch(message, k);

        this.topDocs = topDocs;

        return topDocs
            .map(doc => [
                `Offer:`,
                `name: ${doc.metadata.name}`,
                `description: ${truncate(doc.metadata.description || "", 500)}`,
                `category: ${doc.metadata.category}`,
                `domain: ${doc.metadata.domain}`,
                `pricing: ${doc.metadata.pricing}`,
                `marketplace: ${doc.metadata.marketplace}`,
                `marketplaceUrl: ${doc.metadata.marketplaceUrl}`,
                `url: ${doc.metadata.url}`,
                `provider: ${doc.metadata.provider}`,
                `termsOfUse: ${doc.metadata.termsOfUse}`,
                `type: ${doc.metadata.type}`
            ].join(" - "))
            .join("\n\n---\n\n");
    }

    /**
     * Get the retriever result
     * @description This method is used to get the retriever result
     * @param message
     * @return {Promise<any>}
     */
    public async getRetrieverResult(message: string): Promise<any> {
        Logger.debug({ message: "Connecting to Qdrant..." });

        const embeddings = EmbeddingFactory.get();

        const vectorStore = new QdrantVectorStore(embeddings.getEmbeddingsInterface(), {
            url: process.env.QDRANT_URI,
            collectionName: process.env.QDRANT_COLLECTION
        });

        Logger.debug({ message: "Qdrant vector search..." });
        // Recherche des k documents les plus proches
        const k = 4;

        const retriever = vectorStore.asRetriever();

        const topDocs = await retriever.invoke(message);

        this.topDocs = topDocs;

        if (topDocs.length === 0) return '';

        return topDocs
            .map(doc => [
                `Offer:`,
                `name: ${doc.metadata.name}`,
                `description: ${truncate(doc.metadata.description || "", 500)}`,
                `category: ${doc.metadata.category}`,
                `domain: ${doc.metadata.domain}`,
                `pricing: ${doc.metadata.pricing}`,
                `marketplace: ${doc.metadata.marketplace}`,
                `marketplaceUrl: ${doc.metadata.marketplaceUrl}`,
                `url: ${doc.metadata.url}`,
                `provider: ${doc.metadata.provider}`,
                `termsOfUse: ${doc.metadata.termsOfUse}`,
                `type: ${doc.metadata.type}`
            ].join(" - "))
            .join("\n\n---\n\n");
    }
}
