import { Request, Response, NextFunction } from "express";
import {ReferenceTypeErrors} from "../../errors/reference-type.errors";
import {BadRequestErrors} from "../../errors/bad-request.errors";

/**
 * Middleware to globaly handle error
 * @param err 
 * @param req 
 * @param res 
 * @param next 
 * @returns 
 */
export const globalErrorHandlerMiddlewares = (
  err: Error,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  if (err instanceof ReferenceTypeErrors) {
    return res.status(400).json({
      error: "Unknown Reference Type",
      message: err.message,
    });
  } else if (err instanceof BadRequestErrors) {
    return res.status(400).json(err);
  } else {
    return res.status(500).json({
      error: "Internal Server Error",
      message: "Something went wrong",
    });
  }

  next(err);
};
