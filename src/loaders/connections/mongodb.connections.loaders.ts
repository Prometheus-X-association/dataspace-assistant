import { Collection, Document, MongoClient } from "mongodb";
import { LoggersLibs as Logger } from "../../libs/loggers/loggers.libs";
import { MongoDBSaver } from "@langchain/langgraph-checkpoint-mongodb";
import {MongoConnections} from "../../configs/mongo";

let client: MongoClient | null = null;

export const mongoConnections = new MongoConnections();

/**
 * @description This function is used to get the Mongodb connection
 * @return {Promise<{collection: Collection<Document>, vectorCollection: Collection<Document>}>}
 */
export async function initConnection(): Promise<{
  collection: Collection<Document>;
}> {
  //Get collection
  client = await getMongodbConnection(process.env.MONGODB_URI || "");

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

  mongoConnections.addConnection("source", {
    uri: process.env.MONGODB_URI || "mongodb://localhost:27017",
    dbName: process.env.DB || "source_db",
  });
  mongoConnections.addConnection("destination", {
    uri: process.env.MONGO_DEST_URI || "mongodb://localhost:27017",
    dbName: process.env.MONGO_DEST_DB || "dest_db",
  });

  return { collection };
}

/**
 * return client
 * @param uri
 */
export async function getMongodbConnection(uri: string): Promise<MongoClient> {
  if (client) {
    try {
      await client.db("admin").command({ ping: 1 });
      return client;
    } catch (error) {
      Logger.warn({message: "Connexion inactive. Reconnecting..."});
      client = null;
    }
  }

  if (!uri) throw new Error("MongoDB URI missing");

  client = new MongoClient(uri ?? "");

  try {
    await client.connect();
    await client.db("admin").command({ ping: 1 }); // Vérifie la connexion
    Logger.log({ message: "✅ MongoDB connected"});
    return client;
  } catch (error) {
    Logger.error({ message: "❌ MongoDB connection failed" });
    client = null;
    throw new Error("Unable to connect to MongoDB");
  }
}

/**
 * return chat_history collection
 */
export async function getChatHistoryCollection(): Promise<Collection> {
  if(!client){
    client = await getMongodbConnection(process.env.MONGODB_URI || "");
  }
  return client.db(process.env.DB).collection("chat_history");
}

/**
 * return MongoDBSaver
 */
export async function getMongodbSaver(): Promise<MongoDBSaver> {
  if(!client){
    client = await getMongodbConnection(process.env.MONGODB_URI || "");
  }
  return new MongoDBSaver({
    client,
    dbName: process.env.DB,
  });
}

/**
 * return MongoDBSaver
 */
export async function getReportCollection(): Promise<Collection> {
  if(!client){
    client = await getMongodbConnection(process.env.MONGODB_URI || "");
  }
  return client.db(process.env.DB).collection("reports");
}

/**
 * return file_vector collection
 */
export async function getFileVectorCollection(): Promise<Collection> {
  if(!client){
    client = await getMongodbConnection(process.env.MONGODB_URI || "");
  }
  return client.db(process.env.DB).collection("file_vector");
}

/**
 * return knowledge_vector collection
 */
export async function getKnowledgeVectorCollection(): Promise<Collection> {
  if(!client){
    client = await getMongodbConnection(process.env.MONGODB_URI || "");
  }
  return client.db(process.env.DB).collection("knowledge_vector");
}

/**
 * return building_blocks_vector collection
 */
export async function getBuildingBlockCollection(): Promise<Collection> {
  if(!client){
    client = await getMongodbConnection(process.env.MONGODB_URI || "");
  }
  return client.db(process.env.DB).collection("building_blocks_vector");
}

/**
 * return building_blocks_summary collection
 */
export async function getBuildingBlockSummaryCollection(): Promise<Collection> {
  if(!client){
    client = await getMongodbConnection(process.env.MONGODB_URI || "");
  }
  return client.db(process.env.DB).collection("building_blocks_summary");
}

/**
 * return offers_vector collection
 */
export async function getOfferVectorCollection(): Promise<Collection> {
  if(!client){
    client = await getMongodbConnection(process.env.MONGODB_URI || "");
  }
  return client.db(process.env.DB).collection("offers_vector");
}

/**
 * return onboarding_vector collection
 */
export async function getOnboardingVectorCollection(): Promise<Collection> {
  if(!client){
    client = await getMongodbConnection(process.env.MONGODB_URI || "");
  }
  return client.db(process.env.DB).collection("onboarding_vector");
}

/**
 * return prompts collection
 */
export async function getPromptCollection(): Promise<Collection> {
  if(!client){
    client = await getMongodbConnection(process.env.MONGODB_URI || "");
  }
  return client.db(process.env.DB || "").collection("prompts");
}

/**
 * return admin collection
 */
export async function getAdminCollection(): Promise<Collection> {
  if(!client){
    client = await getMongodbConnection(process.env.MONGODB_URI || "");
  }
  return client.db(process.env.DB || "").collection("admin");
}

/**
 * return report_logs collection
 */
export async function getReportLogsCollection(): Promise<Collection> {
  if(!client){
    client = await getMongodbConnection(process.env.MONGODB_URI || "");
  }
  return client.db(process.env.DB || "").collection("report_logs");
}

/**
 * return visionstrust_vector collection
 */
export async function getVisionstrustVectorCollection(): Promise<Collection> {
  if(!client){
    client = await getMongodbConnection(process.env.MONGODB_URI || "");
  }
  return client.db(process.env.DB).collection("visionstrust_vector");
}

/**
 * return use_cases_vector collection
 */
export async function getUseCasesCollection(): Promise<Collection> {
  if(!client){
    client = await getMongodbConnection(process.env.MONGODB_URI || "");
  }
  return client.db(process.env.DB).collection("use_cases_vector");
}

/**
 * return use_cases_vector collection
 */
export async function getUserMessagesCollection(): Promise<Collection> {
  if(!client){
    client = await getMongodbConnection(process.env.MONGODB_URI || "");
  }
  return client.db(process.env.DB).collection("user_messages");
}
