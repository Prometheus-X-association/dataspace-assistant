import { NextFunction, Request, Response } from 'express';
import {Logger} from "../../libs/loggers";
import {StoreFactory} from "../../factory/store.factory";

/**
 * Embedding route
 * @description This route is used to embed the documents in the database
 * @param req
 * @param res
 * @param next
 * @return {Promise<void>}
 */
export const embedding = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try{
        //Get the store factory
        const store = StoreFactory.get();

        //prepare the collection by creating a summary of each document
        const docs = await store.prepare();

        //response
        res.status(200).json({total_docs: docs});

        //embed the summary and store it in database
        await store.store();

    } catch(err){
        Logger.error({ message: "⛔ Embedding failed" });
        console.error(err)
    }
}