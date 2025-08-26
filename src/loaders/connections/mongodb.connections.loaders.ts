import { MongoClient } from "mongodb";
import {LoggersLibs as Logger} from "../../libs/loggers/loggers.libs";

let client: MongoClient;

/**
 * @description This function is used to get the Mongodb connection
 * @return {Promise<MongoClient>}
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


