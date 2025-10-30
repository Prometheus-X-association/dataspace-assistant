import { Request, Response } from "express";
import { StoreSingletons } from "../../singletons/store.singletons";
import { ModelSingletons } from "../../singletons/model.singletons";
import "dotenv/config";
import { LoggersLibs as Logger } from "../../libs/loggers/loggers.libs";
import {Collection, UUID, Document as MongoDocument } from "mongodb";
import {getOfferVectorCollection, getUseCasesCollection} from "../../loaders/connections/mongodb.connections.loaders";
import {interpretSynthesisResultsPrompt, useCasePrompt} from "../../helpers/prompt.helpers";

/**
 * Chat route
 * @description This route is used to chat with the chatbot by using RAG or Agent
 * @param req
 * @param res
 * @return {Promise<Response>}
 */
export const chat = async (req: Request, res: Response): Promise<Response> => {
  const { message } = req.body;
  let threadId = req.header("x-thread-id");
  const { result, type } = req.query;

  let system = Number(req.query.system);
  let user = Number(req.query.user);

  const store = StoreSingletons.get();
  const model = ModelSingletons.get();

  if (!threadId) threadId = `${new UUID()}`;

  if (isNaN(system)) system = 0;
  if (isNaN(user)) user = 0;

  if (!message || typeof message !== "string") {
    return res.status(400).json({ error: "message is required" });
  }

  const returnResponse = (response: string | undefined) => {
    return res
      .status(200)
      .setHeader(
        "x-assistant-identifier",
        process.env.ASSISTANT_IDENTIFIER ?? "",
      )
      .setHeader("x-thread-id", threadId ?? "")
      .json({
        response,
        ...(store.topDocs && result
          ? { retrievedCount: store.topDocs.length }
          : ""),
        ...(store.topDocs && result
          ? {
              retrievedDocs: store.topDocs.map(
                (el: { metadata: object | string }) => el.metadata,
              ),
            }
          : ""),
      });
  };

  const useRAGAndReturnResponse = async (collection?: Collection<MongoDocument>, prompt?: string): Promise<Response> => {
    const response = await model.useRAG(message, system, user, threadId, collection, prompt);
    return returnResponse(response);
  };

  const useAgentAndReturnResponse = async (): Promise<Response> => {
    const response = await model.useAgent(
      message,
      system,
      user,
      type,
      threadId,
    );
    return returnResponse(response);
  };

  try {
    switch (type) {
      case "rag":
      case "synthesis-matching":
        return await useRAGAndReturnResponse(await getOfferVectorCollection(), await interpretSynthesisResultsPrompt());
      case "usecase":
        return await useRAGAndReturnResponse(await getUseCasesCollection(), await useCasePrompt());
      case "agent":
      case "report":
        return await useAgentAndReturnResponse();
      default:
        return await useRAGAndReturnResponse();
    }
  } catch (err) {
    Logger.error({
      message: `Error /chat`,
      error: err as ErrorConstructor | undefined,
    });
    return res.status(500).json({ error: err });
  }
};
