import { NextFunction, Request, Response } from "express";
import {MongoService} from "../../services/mongo.services";
import crypto from "crypto";

/**
 * @description middleware used to saved user message
 * @param req
 * @param res
 * @param next
 * @returns
 */
export const saveUserMessageMiddleware = async (
    req: Request,
    res: Response,
    next: NextFunction,
) => {
    if (req.body?.message) {
        const collection = await new MongoService().getUserMessagesCollection();

        collection.insertOne({
            message: req?.body?.message,
            //hash IP for RGPD reason
            ip: crypto.createHash("sha256").update(req.ip! + process.env.IP_SALT).digest('hex'),
            threadId: res?.getHeader('x-thread-id'),
            statusCode: res?.statusCode,
            statusMessage: res?.statusMessage,
            createdAt: new Date(),
            url: req?.originalUrl,
            userAgent: req?.headers["user-agent"],
            responseContentLength: res?.getHeader('content-length'),
            reqCreatedAt: req?.headers["createdAt"],
            resCreatedAt: new Date(),
            response: res?.locals?.responseBody,
        }).catch((err) => {
            console.error("Error saving user message:", err);
        });
    }

    next();
};
