import { Request } from "express";
import morgan from "morgan";
import { LoggersLibs as Logger } from "./loggers.libs";

const URLS_TO_SKIP = [
  "web",
  "favicon.ico",
  "vt-admin",
  "images",
  "android",
  "css",
  "javascripts",
  "stylesheets",
];

const stream = {
  write: (message: string) => Logger.morganLog(message),
};

const skip = (req: Request) => {
  for (const url of URLS_TO_SKIP) {
    if (req.originalUrl.startsWith("/" + url)) return true;
  }

  if (req.originalUrl === "/") return true;
  return false;
};

export const morganLoggersLibs = morgan("combined", { stream, skip });
