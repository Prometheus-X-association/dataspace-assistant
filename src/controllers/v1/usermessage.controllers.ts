import { Request, Response } from "express";
import { Logger } from "../../libs/loggers/index.loggers.libs";
import {
    getReportLogsCollection,
    getUserMessagesCollection
} from "../../loaders/connections/mongodb.connections.loaders";
import {ObjectId} from "mongodb";

/**
 * Get a user message log by id
 * @param req
 * @param res
 */
export const getUserMessageById = async (
    req: Request,
    res: Response,
): Promise<Response> => {
    try {
        const { id } = req.params;
        const collection = await getUserMessagesCollection();
        const userMessage = await collection.findOne({ _id: new ObjectId(id) });

        return res.status(200).json({ userMessage });
    } catch (err) {
        Logger.error({ message: "" });
        return res.status(500).json({ err });
    }
};

/**
 * Get all user messages
 * @param req
 * @param res
 */
export const getUserMessages = async (
    req: Request,
    res: Response,
): Promise<Response> => {
    try {
        const collection = await getUserMessagesCollection();
        const userMessages = await collection.find({}).toArray();

        return res.status(200).json({ userMessages });
    } catch (err) {
        Logger.error({ message: (err as any).message });
        return res.status(500).json({ err });
    }
};
