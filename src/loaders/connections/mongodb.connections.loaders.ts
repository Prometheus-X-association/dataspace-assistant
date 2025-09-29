import {Collection, Document, MongoClient} from "mongodb";
import {LoggersLibs as Logger} from "../../libs/loggers/loggers.libs";
import {MongoDBSaver} from "@langchain/langgraph-checkpoint-mongodb";

let client: MongoClient;

/**
 * @description This function is used to get the Mongodb connection
 * @return {Promise<{collection: Collection<Document>, vectorCollection: Collection<Document>}>}
 */

export async function initConnection(): Promise<{collection: Collection<Document>, vectorCollection: Collection<Document>}>{
    //Get collection
    const client = await getMongodbConnection(process.env.MONGODB_URI || "")
    const clientVector = await getMongodbConnection(process.env.VECTOR_URI || process.env.MONGODB_URI || "")
    const collection = client.db(process.env.DB).collection(process.env.COLLECTION!);
    const vectorCollection = clientVector.db(process.env.VECTOR_DB || process.env.DB).collection(process.env.VECTOR_COLLECTION! || process.env.COLLECTION!);

    const vectorCollections =await clientVector.db(process.env.VECTOR_DB || process.env.DB).listCollections().toArray();
    const vectorCollectionsName = vectorCollections.map(el => el.name);

    //Create vector collection if this does not exist
    if(!vectorCollectionsName.includes(process.env.VECTOR_COLLECTION!)){
        await clientVector.db(process.env.VECTOR_DB || process.env.DB).createCollection(process.env.VECTOR_COLLECTION!)
    }

    //Get search indexes name
    const searchIndexes = await vectorCollection.listSearchIndexes().toArray();
    const searchIndexesName = searchIndexes.map(el => el.name);

    //create search indexes named embedding if it doesn't exist
    if(!searchIndexesName.includes(process.env.EMBEDDING_INDEX_NAME || "embedding")){
        await vectorCollection.createSearchIndex({
            name: process.env.EMBEDDING_INDEX_NAME || "embedding",
            definition: {
                fields: [
                    {
                        type: process.env.EMBEDDING_TYPE|| "vector",
                        numDimensions: parseInt(process.env.EMBEDDING_DIMENSIONS || "1024"),
                        path: "embedding",
                        similarity: process.env.EMBEDDING_SIMILARITY || "cosine"
                    }
                ]
            },
            type: "vectorSearch"
        })
    }

    return { collection, vectorCollection }
}

/**
 * return client
 * @param uri
 */
export async function getMongodbConnection(uri: string): Promise<MongoClient> {
    if (client) {
        return client;
    }

    client = new MongoClient(uri ?? "");
    await client.connect()
        .then(() => Logger.log({message: "✅ Mongodb connecté !"}))
        .catch((err) => console.error.bind(console, "MongoDB connection error: "));

    return client;
}

/**
 * return chat_history collection
 */
export async function getChatHistoryCollection(): Promise<Collection> {
    const client = await getMongodbConnection(process.env.MONGODB_URI || process.env.MONGODB_VECTOR_URI || '')
    return client.db(process.env.DB || process.env.VECTOR_DB).collection('chat_history');
}

/**
 * return MongoDBSaver
 */
export async function getMongodbSaver(): Promise<MongoDBSaver> {
    const client = await getMongodbConnection(process.env.MONGODB_VECTOR_URI || process.env.MONGODB_URI || '')
    return new MongoDBSaver({ client, dbName: process.env.VECTOR_DB || process.env.DB });
}

/**
 * return MongoDBSaver
 */
export async function getReportCollection(): Promise<Collection> {
    const client = await getMongodbConnection(process.env.MONGODB_VECTOR_URI  || process.env.MONGODB_URI || '')
    return client.db(process.env.DB || process.env.VECTOR_DB).collection('reports');
}

