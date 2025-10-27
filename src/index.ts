import express from "express";
import { loadRoutes } from "./routes/v1/index.router";
import "./configs/index.configs";
import { initConnection } from "./loaders/connections/mongodb.connections.loaders";
import { StoreSingletons } from "./singletons/store.singletons";
import { EmbeddingSingletons } from "./singletons/embedding.singletons";
import { ModelSingletons } from "./singletons/model.singletons";
import cors from "cors";
import fileUpload from "express-fileupload";
import {Logger, morganLoggersLibs} from "./libs/loggers/index.loggers.libs";

async function start() {
  const app = express();

  //Cors + expose headers
  app.use(
    cors({
      origin: true,
      credentials: true,
      exposedHeaders: ["x-thread-id", "x-assistant-identifier"],
    }),
  );

  app.use(express.json());

  //allow the file upload
  app.use(fileUpload());

  app.set('json spaces', 2);

  app.use(morganLoggersLibs);

  // Get collections
  const { collection } = await initConnection();

  // Init Singletons
  EmbeddingSingletons.init();
  StoreSingletons.init(collection);
  // Model depend on store + embedding init
  ModelSingletons.init();

  // Load routes
  loadRoutes(app);

  // Launch app
  app.listen(parseInt(process.env.PORT || "3000"), "0.0.0.0", () =>
    Logger.info({
      message: `🚀 Server running on http://localhost:${process.env.PORT || 3000}`,
    }),
  );
}

start().catch((error) => Logger.error({ message: error }));
