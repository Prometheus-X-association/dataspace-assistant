import {NextFunction, Request, Response} from 'express';
import {MongoDBAtlasVectorSearch} from "@langchain/mongodb";
import {HumanMessage, SystemMessage} from "@langchain/core/messages";
import {Logger} from "../../libs/loggers";
import {systemPrompt, userPrompt} from "../../helpers/prompt.helpers";
import {StoreFactory} from "../../factory/store.factory";
import {ModelFactory} from "../../factory/model.factory";

export const mongoAtlasChat = async (req: Request, res: Response, next: NextFunction) => {
    const {message} = req.body;
    const {result} = req.query;
    if (!message || typeof message !== "string") {
        return res.status(400).json({error: "message is required"});
    }

    try {
        const store = StoreFactory.get();
        const model = ModelFactory.get();

        const contextTexts = await store.retriever(message);

        const response = await model.invoke([
            new SystemMessage(systemPrompt),
            new HumanMessage(userPrompt(contextTexts, message))
        ]);

        res.json({
            response,
            ...(result ? { retrieved_count: store.topDocs.length } : ''),
            ...(result ? { retrieved_docs: store.topDocs } : ''),
        });
    } catch (err) {
        console.error(err)
        Logger.error({ message: `Error /mongoatlas/chat`, error: (err as ErrorConstructor | undefined) });
        res.status(500).json({error: err});
    }
}