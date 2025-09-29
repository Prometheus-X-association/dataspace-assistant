import express from "express";
import {loadRoutes} from "./routes/v1/index.router";
import './configs/index.configs';
import {initConnection} from "./loaders/connections/mongodb.connections.loaders";
import {StoreSingletons} from "./singletons/store.singletons";
import {EmbeddingSingletons} from "./singletons/embedding.singletons";
import {ModelSingletons} from "./singletons/model.singletons";
import cors from 'cors';
import fileUpload from "express-fileupload";

async function start() {
    const app = express();

    app.use(cors({ origin: true, credentials: true, exposedHeaders: ["x-thread-id"]}));
    app.use(express.json());

    app.use(fileUpload());

    //Get collections
    const { collection, vectorCollection } = await initConnection();

    //Init Singletons
    EmbeddingSingletons.init();
    StoreSingletons.init(collection, vectorCollection);
    //Model depend on store + embedding init
    ModelSingletons.init();

    //Load routes
    loadRoutes(app);

    //Launch app
    app.listen(process.env.PORT || 3000, () => console.log(`🚀 Server running on http://localhost:${process.env.PORT || 3000}`));
}

start().catch(console.error);
