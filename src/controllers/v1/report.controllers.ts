import { Request, Response } from "express";
import { Logger } from "../../libs/loggers/index.loggers.libs";
import { getReportCollection } from "../../loaders/connections/mongodb.connections.loaders";

/**
 * Get all the reports, the pageContent is mapped by reportId
 * @param req
 * @param res
 */
export const getReports = async (
  req: Request,
  res: Response,
): Promise<Response> => {
  try {
    const collection = await getReportCollection();

    const rawReports = await collection
      .find({})
      .project({ embedding: 0 })
      .toArray();

    const reports = rawReports.reduce((acc, curr) => {
      const reportId = curr.reportId;

      if (!acc[reportId]) {
        acc[reportId] = [];
      }
      acc[reportId].push(curr.pageContent);
      return acc;
    }, {});

    return res.status(200).json({ reports });
  } catch (err) {
    Logger.error({ message: (err as Error).message });
    return res.status(500).json({ err });
  }
};

/**
 * Get a report by reportId
 * @param req
 * @param res
 */
export const getReportById = async (
  req: Request,
  res: Response,
): Promise<Response> => {
  try {
    const { id } = req.params;
    const collection = await getReportCollection();
    const report = await collection
      .find({ reportId: id }, { projection: { embedding: 0 } })
      .toArray();

    return res
      .status(200)
      .json({ report: report.map((element) => element.pageContent) });
  } catch (err) {
    Logger.error({ message: (err as Error).message });
    return res.status(500).json({ err });
  }
};
