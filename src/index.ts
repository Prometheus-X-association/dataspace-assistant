import express from "express";
import {loadRoutes} from "./routes/v1/index.router";
import './config';
import {getMongodbConnection} from "./loaders/connections/mongodb.connections.loaders";
import {StoreFactory} from "./factory/store.factory";
import {EmbeddingFactory} from "./factory/embedding.factory";
import {ModelFactory} from "./factory/model.factory";
import cors from 'cors';

async function start() {
    const app = express();

    app.use(cors({ origin: true, credentials: true }));
    app.use(express.json());

    //Get collection
    const client = await getMongodbConnection(process.env.MONGODB_URI || "")
    const clientVector = await getMongodbConnection(process.env.VECTOR_URI || process.env.MONGODB_URI || "")
    const collection = client.db(process.env.DB).collection(process.env.COLLECTION!);
    const vectorCollection = clientVector.db(process.env.VECTOR_DB || process.env.DB).collection(process.env.VECTOR_COLLECTION! || process.env.COLLECTION!);

    EmbeddingFactory.init();
    StoreFactory.init(collection, vectorCollection);
    //Model depend on store + embedding init
    ModelFactory.init();

    loadRoutes(app);

    app.listen(process.env.PORT || 3000, () => console.log(`🚀 Server running on http://localhost:${process.env.PORT || 3000}`));
}

start().catch(console.error);
