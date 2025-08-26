import express from "express";
import {loadRoutes} from "./routes/v1/index.router";
import './configs/index.configs';
import {getMongodbConnection} from "./loaders/connections/mongodb.connections.loaders";
import {StoreSingletons} from "./singletons/store.singletons";
import {EmbeddingSingletons} from "./singletons/embedding.singletons";
import {ModelSingletons} from "./singletons/model.singletons";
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

    //create search indexes named embedding if it doesn't exist
    await vectorCollection.createSearchIndex({
        name: "embedding",
        definition: {
            fields: [
                {
                    type: "vector",
                    numDimensions: 1024,
                    path: "embedding",
                    similarity: "cosine"
                }
            ]
        },
        type: "vectorSearch"
    })

    EmbeddingSingletons.init();
    StoreSingletons.init(collection, vectorCollection);
    //Model depend on store + embedding init
    ModelSingletons.init();

    loadRoutes(app);

    app.listen(process.env.PORT || 3000, () => console.log(`🚀 Server running on http://localhost:${process.env.PORT || 3000}`));
}

start().catch(console.error);
