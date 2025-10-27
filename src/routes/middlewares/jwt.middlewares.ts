import { NextFunction, Request, Response } from "express";
import jwt, { JwtPayload } from "jsonwebtoken";

/**
 * @description middleware used to validate jwt
 * @param req
 * @param res
 * @param next
 * @returns
 */
export const jwtMiddlewares = (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res
      .status(401)
      .json({ message: "Authorization header missing or invalid" });
  }

  const token = authHeader.slice(7);
  try {
    const decodedToken = jwt.verify(
      token,
      process.env.JWT_SECRET_KEY ?? "123",
    ) as JwtPayload;

    if (!decodedToken || typeof decodedToken !== "object") {
      throw new Error("Invalid token content");
    }

    next();
  } catch (error) {
    return res.status(401).json({ message: "Invalid or expired token" });
  }
};
