import {NextFunction, Request, Response} from "express";
import { StoreSingletons } from "../../singletons/store.singletons";
import { ModelSingletons } from "../../singletons/model.singletons";
import "dotenv/config";
import { LoggersLibs as Logger } from "../../libs/loggers/loggers.libs";
import {Collection, UUID, Document as MongoDocument } from "mongodb";
import {interpretSynthesisResultsPrompt, useCasePrompt} from "../../helpers/prompt.helpers";
import {MongoService} from "../../services/mongo.services";

/**
 * Chat route
 * @description This route is used to chat with the chatbot by using RAG or Agent
 * @param req
 * @param res
 * @param next
 * @return {Promise<Response>}
 */
export const chat = async (req: Request, res: Response, next: NextFunction) => {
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
    res.status(400).json({ error: "message is required" });
  }

  const returnResponse = (response: string | undefined) => {
    res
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

  const useRAGAndReturnResponse = async (collection?: Collection<MongoDocument>, prompt?: string) => {
    const response = await model.useRAG(message, system, user, threadId, collection, prompt);
    returnResponse(response);
  };

  const useAgentAndReturnResponse = async () => {
    const response = await model.useAgent(
      message,
      system,
      user,
      type,
      threadId,
    );
    returnResponse(response);
  };

  try {
    switch (type) {
      case "rag":
      case "synthesis":
        await useRAGAndReturnResponse(await new MongoService().getOfferVectorCollection(), await interpretSynthesisResultsPrompt());
        break;
      case "usecase":
        await useRAGAndReturnResponse(await new MongoService().getUseCasesCollection(), await useCasePrompt());
        break;
      case "agent":
      case "report":
        await useAgentAndReturnResponse();
        break;
      default:
        await useRAGAndReturnResponse();
        break;
    }
    next();
  } catch (err) {
    Logger.error({
      message: `Error /chat`,
      error: err as ErrorConstructor | undefined,
    });
    res.status(500).json({ error: err });
  }
};
