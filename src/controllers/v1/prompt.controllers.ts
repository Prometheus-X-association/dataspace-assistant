import { Request, Response } from "express";
import { Logger } from "../../libs/loggers/index.loggers.libs";
import { getPromptCollection } from "../../loaders/connections/mongodb.connections.loaders";
import { ObjectId } from "mongodb";

/**
 * Get all prompts
 * @param req
 * @param res
 */
export const getPrompts = async (
  req: Request,
  res: Response,
): Promise<Response> => {
  try {
    const collection = await getPromptCollection();

    const prompts = await collection.find({}).toArray();

    return res.status(200).json({ prompts });
  } catch (err) {
    Logger.error({ message: (err as Error).message });
    return res.status(500).json({ err });
  }
};

/**
 * Get a prompt by id
 * @param req
 * @param res
 */
export const getPromptById = async (
  req: Request,
  res: Response,
): Promise<Response> => {
  try {
    const { id } = req.params;
    const collection = await getPromptCollection();
    const prompt = await collection.findOne({ _id: new ObjectId(id) });

    return res.status(200).json({ prompt });
  } catch (err) {
    Logger.error({ message: "" });
    return res.status(500).json({ err });
  }
};

/**
 * Create a new prompt
 * @param req
 * @param res
 */
export const createPrompt = async (
  req: Request,
  res: Response,
): Promise<Response> => {
  try {
    const { type, prompt, description, tags } = req.body;

    if (!type || !prompt) {
      return res.status(400).json({ message: "Type and prompt are required" });
    }

    const collection = await getPromptCollection();
    const newPrompt = await collection.insertOne({
      type,
      prompt,
      description,
      tags,
      updatedAt: new Date(),
    });

    return res.status(201).json({ newPrompt });
  } catch (err) {
    Logger.error({ message: (err as Error).message });
    return res.status(500).json({ err });
  }
};

/**
 * Update a prompt by id
 * @param req
 * @param res
 */
export const updatePrompt = async (
  req: Request,
  res: Response,
): Promise<Response> => {
  try {
    const { id } = req.params;
    const { type, prompt, description, tags } = req.body;
    const collection = await getPromptCollection();
    const promptToUpdate = await collection.findOne({
      _id: new ObjectId(id),
    });

    if (!promptToUpdate) {
      return res.status(404).json({ message: "Prompt not found" });
    }

    promptToUpdate.type = type ?? promptToUpdate.type;
    promptToUpdate.prompt = prompt ?? promptToUpdate.prompt;
    promptToUpdate.description = description ?? promptToUpdate.description;
    promptToUpdate.tags = tags ?? promptToUpdate.tags;

    await collection.updateOne(
      { _id: new ObjectId(id) },
      { $set: promptToUpdate },
    );

    return res.status(200).json({ prompt: promptToUpdate });
  } catch (err) {
    Logger.error({ message: "" });
    return res.status(500).json({ err });
  }
};

/**
 * Delete a prompt by id
 * @param req
 * @param res
 */
export const deletePrompt = async (
  req: Request,
  res: Response,
): Promise<Response> => {
  try {
    const { id } = req.params;
    const collection = await getPromptCollection();
    const promptToDelete = await collection.findOneAndDelete({
      _id: new ObjectId(id),
    });

    if (!promptToDelete) {
      return res.status(404).json({ message: "Prompt not found" });
    }

    return res.status(200).json({ prompt: promptToDelete });
  } catch (err) {
    Logger.error({ message: "" });
    return res.status(500).json({ err });
  }
};
