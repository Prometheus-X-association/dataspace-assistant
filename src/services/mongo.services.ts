import { MongoClient, Collection, Db, Document as MongodbDocument } from "mongodb";
import { MongoConnections } from "../configs/mongo";
import {MongoDBSaver} from "@langchain/langgraph-checkpoint-mongodb";

export class MongoService {
    private clients: Record<string, MongoClient> = {};
    mongoConnections = new MongoConnections();
    private _collection!: Collection<MongodbDocument>;

    constructor() {
        this.mongoConnections.addConnection("source", {
            uri: process.env.MONGODB_URI || "mongodb://localhost:27017",
            dbName: process.env.DB || "source_db",
        });
        this.mongoConnections.addConnection("destination", {
            uri: process.env.MONGO_DEST_URI || "mongodb://localhost:27017",
            dbName: process.env.MONGO_DEST_DB || "dest_db",
        });
    }

    /**
     * memory getter
     */
    get collection(): Collection<MongodbDocument> {
        return this._collection;
    }

    /**
     * @description This function is used to get the Mongodb connection
     * @return {Promise<{collection: Collection<MongodbDocument>, vectorCollection: Collection<MongodbDocument>}>}
     */
    async initConnection(): Promise<void> {
        //Get collection
        const client = await this.getClient("source");

        const collection = client
            .db(process.env.DB)
            .collection(process.env.COLLECTION!);

        const collections = await client
            .db(process.env.DB)
            .listCollections()
            .toArray();
        const collectionsName = collections.map((el) => el.name);

        //Create vector collection if this does not exist
        if (!collectionsName.includes(process.env.COLLECTION!)) {
            await client.db(process.env.DB).createCollection(process.env.COLLECTION!);
        }

        //Get search indexes name
        const searchIndexes = await collection.listSearchIndexes().toArray();
        const searchIndexesName = searchIndexes.map((el) => el.name);

        //create search indexes named embedding if it doesn't exist
        if (
            !searchIndexesName.includes(process.env.EMBEDDING_INDEX_NAME || "embedding")
        ) {
            await collection.createSearchIndex({
                name: process.env.EMBEDDING_INDEX_NAME || "embedding",
                definition: {
                    fields: [
                        {
                            type: process.env.EMBEDDING_TYPE || "vector",
                            numDimensions: parseInt(process.env.EMBEDDING_DIMENSIONS || "1024"),
                            path: "embedding",
                            similarity: process.env.EMBEDDING_SIMILARITY || "cosine",
                        },
                    ],
                },
                type: "vectorSearch",
            });
        }

        this._collection = collection;
    }

    private async getClient(connectionName: string): Promise<MongoClient> {
        if (!this.clients[connectionName]) {
            const config = this.mongoConnections.getConnection(connectionName);
            const client = new MongoClient(config.uri);
            await client.connect();
            this.clients[connectionName] = client;
        }
        return this.clients[connectionName];
    }

    async getCollection(
        connectionName: string,
        collectionName: string
    ): Promise<Collection> {
        const client = await this.getClient(connectionName);
        const config = this.mongoConnections.getConnection(connectionName);
        return client.db(config.dbName).collection(collectionName);
    }


    /**
     * return MongoDBSaver
     */
    async getMongodbSaver(): Promise<MongoDBSaver> {
        const client = await this.getClient("source");
        return new MongoDBSaver({
            client,
            dbName: process.env.DB,
        });
    }

    async getDatabase(connectionName: string): Promise<Db> {
        const client = await this.getClient(connectionName);
        const config = this.mongoConnections.getConnection(connectionName);
        return client.db(config.dbName);
    }

    /**
     * return chat_history collection
     */
    async getChatHistoryCollection(): Promise<Collection> {
        const config = await this.getDatabase("source");
        return config.collection("chat_history");
    }

    /**
     * return reports collection
     */
    async getReportCollection(): Promise<Collection> {
        const config = await this.getDatabase("source");
        return config.collection("reports");
    }

    /**
     * return file_vector collection
     */
    async getFileVectorCollection(): Promise<Collection> {
        const config = await this.getDatabase("source");
        return config.collection("file_vector");
    }

    /**
     * return knowledge_vector collection
     */
    async getKnowledgeVectorCollection(): Promise<Collection> {
        const config = await this.getDatabase("source");
        return config.collection("knowledge_vector");
    }

    /**
     * return building_blocks_vector collection
     */
    async getBuildingBlockCollection(): Promise<Collection> {
        const config = await this.getDatabase("source");
        return config.collection("building_blocks_vector");
    }

    /**
     * return building_blocks_summary collection
     */
    async getBuildingBlockSummaryCollection(): Promise<Collection> {
        const config = await this.getDatabase("source");
        return config.collection("building_blocks_summary");
    }

    /**
     * return offers_vector collection
     */
    async getOfferVectorCollection(): Promise<Collection> {
        const config = await this.getDatabase("source");
        return config.collection("offers_vector");
    }

    /**
     * return onboarding_vector collection
     */
    async getOnboardingVectorCollection(): Promise<Collection> {
        const config = await this.getDatabase("source");
        return config.collection("onboarding_vector");
    }

    /**
     * return prompts collection
     */
    async getPromptCollection(): Promise<Collection> {
        const config = await this.getDatabase("source");
        return config.collection("prompts");
    }

    /**
     * return admin collection
     */
    async getAdminCollection(): Promise<Collection> {
        const config = await this.getDatabase("source");
        return config.collection("admin");
    }

    /**
     * return report_logs collection
     */
    async getReportLogsCollection(): Promise<Collection> {
        const config = await this.getDatabase("source");
        return config.collection("report_logs");
    }

    /**
     * return visionstrust_vector collection
     */
    async getVisionstrustVectorCollection(): Promise<Collection> {
        const config = await this.getDatabase("source");
        return config.collection("visionstrust_vector");
    }

    /**
     * return use_cases_vector collection
     */
    async getUseCasesCollection(): Promise<Collection> {
        const config = await this.getDatabase("source");
        return config.collection("use_cases_vector");
    }

    /**
     * return use_cases_vector collection
     */
    async getUserMessagesCollection(): Promise<Collection> {
        const config = await this.getDatabase("source");
        return config.collection("user_messages");
    }
}
