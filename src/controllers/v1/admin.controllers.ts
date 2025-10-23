import { Request, Response } from "express";
import { getAdminCollection } from "../../loaders/connections/mongodb.connections.loaders";
import { Logger } from "../../libs/loggers/index.loggers.libs";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

/**
 * Admin login route
 * @param req
 * @param res
 */
export const adminLogin = async (
  req: Request,
  res: Response,
): Promise<Response> => {
  try {
    const { username, password } = req.body;

    const collection = await getAdminCollection();

    const admin = await collection.findOne({ username });

    if (!admin) {
      return res.status(401).json({ message: "Invalid username or password" });
    }

    const login = bcrypt.compareSync(password, admin?.password);

    if (!login) {
      return res.status(401).json({ message: "Invalid username or password" });
    }

    const jwtPayload = {
      sub: admin._id,
    };

    const jwtOptions: jwt.SignOptions = {
      expiresIn: "1h",
    };

    const token = jwt.sign(
      jwtPayload,
      process.env.JWT_SECRET_KEY ?? "123",
      jwtOptions,
    );

    return res.status(200).json({ token });
  } catch (err) {
    Logger.error({ message: "⛔ Admin login failed" });
    return res.status(500).json({ message: `${err}` });
  }
};

/**
 * Admin sign up route
 * @param req
 * @param res
 */
export const adminSignUp = async (
  req: Request,
  res: Response,
): Promise<Response> => {
  try {
    const { username, password } = req.body;
    const collection = await getAdminCollection();

    const hashPassword = bcrypt.hashSync(password, bcrypt.genSaltSync(8));

    await collection.insertOne({ username, password: hashPassword });

    return res.status(201).json({ message: "Admin created successfully" });
  } catch (err) {
    Logger.error({ message: "⛔ Admin sign up failed" });
    return res.status(500).json({ message: `${err}` });
  }
};
