import { Request, Response } from "express";
import { Logger } from "../../libs/loggers/index.loggers.libs";
import { getReportLogsCollection } from "../../loaders/connections/mongodb.connections.loaders";

/**
 * Get a report log by id
 * @param req
 * @param res
 */
export const getLogById = async (
  req: Request,
  res: Response,
): Promise<Response> => {
  try {
    const { id } = req.params;
    const collection = await getReportLogsCollection();
    const prompt = await collection.findOne({ reportId: id });

    return res.status(200).json({ prompt });
  } catch (err) {
    Logger.error({ message: "" });
    return res.status(500).json({ err });
  }
};
