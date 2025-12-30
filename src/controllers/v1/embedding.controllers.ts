import { Request, Response } from "express";
import { StoreSingletons } from "../../singletons/store.singletons";
import { LoggersLibs as Logger } from "../../libs/loggers/loggers.libs";

/**
 * Embedding route
 * @description This route is used to embed the documents in the database
 * @param req
 * @param res
 * @return {Promise<void>}
 */
export const embedding = async (req: Request, res: Response): Promise<void> => {
  try {
    const {
      sourceConnection,
      sourceCollection,
      destConnection,
      destCollection,
      summary,
    } = req.body;

    const store = StoreSingletons.get();

    const docs = await store.prepare({
          sourceConnection,
          sourceCollection,
          summary,
        });

    res.status(200).json({ total_docs: docs });

    await store.store({destConnection, destCollection});
  } catch (err) {
    Logger.error({ message: "⛔ Embedding failed" });
    res.status(500).json({ message: `${err}` });
  }
};

/**
 * Embedding a file to the vector collection
 * @description This route is used to embed the documents in the database
 * @param req
 * @param res
 * @return {Promise<void>}
 */
export const embeddingFile = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const { metadata, collectionName, summary } = req.body;

    const files = req.files;

    if (!files || !files?.file) {
      res.status(404).json({ message: "File was not found" });
      return;
    }

    const file = files?.file;

    const store = StoreSingletons.get();

    const chunks = await store.prepareFile(file, metadata, summary);

    res.status(200).json({ total_chunks: chunks });

    await store.storeFile(collectionName);
  } catch (err) {
    Logger.error({ message: "⛔ Embedding failed" });
    res.status(500).json({ message: `${err}` });
  }
};
