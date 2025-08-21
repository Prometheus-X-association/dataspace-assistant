import { NextFunction, Request, Response } from 'express';
import {Logger} from "../../libs/loggers";
import {StoreFactory} from "../../factory/store.factory";
import {ModelFactory} from "../../factory/model.factory";
import "dotenv/config";


/**
 * Chat route
 * @description This route is used to chat with the chatbot by using RAG or Agent
 * @param req
 * @param res
 * @param next
 * @return {Promise<Response>}
 */
export const chat = async (req: Request, res: Response, next: NextFunction) => {
    const {message} = req.body;
    const {result, type} = req.query;

    const store = StoreFactory.get();
    const model = ModelFactory.get();

    const threadId = Date.now().toString();

    let system = Number(req.query.system);
    let user = Number(req.query.user);

    if (isNaN(system)) system = 0;
    if (isNaN(user)) user = 0;

    if (!message || typeof message !== "string") {
        return res.status(400).json({error: "message is required"});
    }

    const useRAGAndReturnResponse = async () => {
        const response = await model.useRAG(message, system, user)
        return res.setHeader('x-assistant-identifier', process.env.ASSISTANT_IDENTIFIER ?? '').json({
            response,
            ...(store.topDocs ? {retrievedCount: store.topDocs.length} : ''),
            ...(store.topDocs ? {retrievedDocs: store.topDocs.map((el: { metadata: any; }) => el.metadata)} : ''),
        });
    }

    const useAgentAndReturnResponse = async () => {
        const response = await model.useAgent(message, system, user, threadId);
        return res
            .setHeader('x-assistant-identifier', process.env.ASSISTANT_IDENTIFIER ?? '')
            .setHeader('x-thread-id', threadId ?? '')
            .json({
                response,
                ...(store.topDocs ? {retrievedCount: store.topDocs.length} : ''),
                ...(store.topDocs ? {retrievedDocs: store.topDocs.map((el: { metadata: any; }) => el.metadata)} : ''),
            });
    }

    try {
        switch(type){
            case 'rag': {
                return useRAGAndReturnResponse();
            }
            case 'agent': {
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

/**
 * Thread route
 * @description This route is used to chat with the chatbot by using RAG or Agent
 * @param req
 * @param res
 * @param next
 * @return {Promise<Response>}
 */
export const thread = async (req: Request, res: Response, next: NextFunction) => {
    const {message} = req.body;
    const {result, type} = req.query;

    const model = ModelFactory.get();
    const store = StoreFactory.get();

    let system = Number(req.query.system);
    let user = Number(req.query.user);

    if (isNaN(system)) system = 0;
    if (isNaN(user)) user = 0;

    if (!message || typeof message !== "string") {
        return res.status(400).json({error: "message is required"});
    }

    try {
        const { threadId } = req.params;
        const { message } = req.body;
        try {
            const response = await model.useAgent(message, system, user, threadId);
            return res
                .setHeader('x-assistant-identifier', process.env.ASSISTANT_IDENTIFIER ?? '')
                .setHeader('x-thread-id', threadId ?? '')
                .json({
                    response,
                    ...(store.topDocs ? {retrievedCount: store.topDocs.length} : ''),
                    ...(store.topDocs ? {retrievedDocs: store.topDocs.map((el: { metadata: any; }) => el.metadata)} : ''),
                });
        } catch (error) {
            console.error('Error in chat:', error);
            res.status(500).json({ error: 'Internal server error' });
        }
    } catch (err) {
        console.error(err)
        Logger.error({ message: `Error /chat`, error: (err as ErrorConstructor | undefined) });
        res.status(500).json({error: err});
    }
}
