import { Collection, MongoClient } from "mongodb";
import { LoggersLibs as Logger } from "../../libs/loggers/loggers.libs";
import { MongoDBSaver } from "@langchain/langgraph-checkpoint-mongodb";
import {MongoConnections} from "../../configs/mongo";

let client: MongoClient | null = null;

export const mongoConnections = new MongoConnections();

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
    await client.db("admin").command({ ping: 1 });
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
 * return product_vector collection
 */
export async function getProductVectorCollection(): Promise<Collection> {
  if(!client){
    client = await getMongodbConnection(process.env.MONGODB_URI || "");
  }
  return client.db(process.env.DB).collection("product_vector");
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
