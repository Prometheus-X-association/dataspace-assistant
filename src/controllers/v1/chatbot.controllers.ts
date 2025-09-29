import { NextFunction, Request, Response } from 'express';
import {StoreSingletons} from "../../singletons/store.singletons";
import {ModelSingletons} from "../../singletons/model.singletons";
import "dotenv/config";
import {LoggersLibs as Logger} from "../../libs/loggers/loggers.libs";
import {v4 as uuidv4} from 'uuid';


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
    let threadId = req.header('x-thread-id')
    const { result, type} = req.query;

    let system = Number(req.query.system);
    let user = Number(req.query.user);

    const store = StoreSingletons.get();
    const model = ModelSingletons.get();

    if(!threadId) threadId = `${uuidv4()}`;

    if (isNaN(system)) system = 0;
    if (isNaN(user)) user = 0;

    if (!message || typeof message !== "string") {
        return res.status(400).json({error: "message is required"});
    }

    const returnResponse = (response: string | undefined) => {
        return res
            .setHeader('x-assistant-identifier', process.env.ASSISTANT_IDENTIFIER ?? '')
            .setHeader('x-thread-id', threadId ?? '')
            .json({
                response,
                ...(store.topDocs && result ? {retrievedCount: store.topDocs.length} : ''),
                ...(store.topDocs && result  ? {retrievedDocs: store.topDocs.map((el: { metadata: any; }) => el.metadata)} : ''),
            });
    }

    const useRAGAndReturnResponse = async () => {
        const response = await model.useRAG(message, system, user, threadId)
        returnResponse(response);
    }

    const useAgentAndReturnResponse = async () => {
        const response = await model.useAgent(message, system, user, type, threadId);
        returnResponse(response);
    }

    try {
        switch(type){
            case 'rag': {
                return useRAGAndReturnResponse();
            }
            case 'agent': case 'report': {
               return useAgentAndReturnResponse();
            }
            default: {
                return useRAGAndReturnResponse();
            }
        }
    } catch (err) {
        console.error(err)
        Logger.error({ message: `Error /chat`, error: (err as ErrorConstructor | undefined) });
        res.status(500).json({error: err});
    }
}
