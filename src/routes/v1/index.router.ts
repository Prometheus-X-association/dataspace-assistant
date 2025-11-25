import { Application, Request, Response } from "express";

// Routes
import { globalErrorHandlerMiddlewares } from "../middlewares/global-error-handler.middlewares";
import swaggerJSDoc from "swagger-jsdoc";
import { OpenAPIOption } from "../../configs/openapi.configs";
import { serve, setup } from "swagger-ui-express";
import { chat } from "../../controllers/v1/chatbot.controllers";
import { adminRequired } from "../middlewares/admin.middlewares";
import {
  embedding,
  embeddingFile,
} from "../../controllers/v1/embedding.controllers";
import {
  adminLogin,
  adminSignUp,
} from "../../controllers/v1/admin.controllers";
import {
  createPrompt,
  deletePrompt,
  getPromptById,
  getPrompts,
  updatePrompt,
} from "../../controllers/v1/prompt.controllers";
import { jwtMiddlewares } from "../middlewares/jwt.middlewares";
import {
  getReportById,
  getReports,
} from "../../controllers/v1/report.controllers";
import {saveUserMessageMiddleware} from "../middlewares/message.middlewares";
import {getUserMessageById, getUserMessages} from "../../controllers/v1/usermessage.controllers";
import {getLogById} from "../../controllers/v1/log.controllers";

const API_PREFIX = "/v1";

/**
 * @swagger
 * components:
 *   securitySchemes:
 *     adminKey:
 *       type: apiKey
 *       in: header
 *       name: x-assistant-admin-key
 *     adminJwt:
 *       type: http
 *       scheme: bearer
 */

/**
 * @swagger
 * tags:
 *   name: Embedding
 *   description: Embedding Routes
 */

/**
 * @swagger
 * tags:
 *   name: Chat
 *   description: Chat Routes
 */

// Setup Swagger JSDoc
const specs = swaggerJSDoc(OpenAPIOption);

/**
 * @description load the app routes
 * @param app
 */
export const loadRoutes = (app: Application) => {
  app.use("/docs", serve, setup(specs));

  /**
   * @swagger
   * /health:
   *   get:
   *     summary: Health
   *     produces:
   *       - application/json
   *     responses:
   *       '200':
   *         description: Successful response
   */
  app.get("/health", (req: Request, res: Response) => {
    res.json({ status: "OK" });
  });

  /**
   * @swagger
   * /v1/chat:
   *   post:
   *     summary: chat
   *     tags: [Chat]
   *     produces:
   *       - application/json
   *     parameters:
   *       - name: result
   *         description: optional query params to retrieve the bests result in the response
   *         in: query
   *         required: false
   *         type: boolean
   *       - name: type
   *         description: Mandatory query params to select the type of chatbot used
   *         in: query
   *         required: true
   *         type: string
   *         example: rag, synthesis, usecase, agent, report
   *       - name: user
   *         description: optional query params to select the user prompt used by the chatbot
   *         in: query
   *         required: false
   *         type: number
   *         example: 0
   *       - name: system
   *         description: optional query params to select the system prompt used by the chatbot
   *         in: query
   *         required: false
   *         type: number
   *         example: 0
   *     requestBody:
   *      content:
   *       application/json:
   *         schema:
   *           type: object
   *           properties:
   *             message:
   *               description: message for LLM
   *               type: string
   *     responses:
   *       '200':
   *         description: Successful response
   */
  app.post(`${API_PREFIX}/chat`, chat, saveUserMessageMiddleware);

  /**
   * @swagger
   * /v1/embedding:
   *   post:
   *     summary: Embed the collection given in .env
   *     tags: [Embedding]
   *     security:
   *       - adminKey: []
   *     produces:
   *       - application/json
   *     requestBody:
   *      content:
   *       application/json:
   *         schema:
   *           type: object
   *           properties:
   *             summary:
   *               description: summary of each document to be embedded
   *               type: string
   *             sourceConnection:
   *               description: source connection name
   *               type: string
   *               example: source
   *             sourceCollection:
   *               description: source collection name
   *               type: string
   *               example: offers
   *             destConnection:
   *               description: destination connection name
   *               type: string
   *               example: destination
   *             destCollection:
   *               description: destination collection name
   *               type: string
   *               example: offers_vector
   *     responses:
   *       '200':
   *         description: Successful response
   */
  app.post(`${API_PREFIX}/embedding`, adminRequired, embedding);

  /**
   * @swagger
   * /v1/embedding/file:
   *   post:
   *     summary: embed a file
   *     tags: [Embedding]
   *     security:
   *       - adminKey: []
   *     produces:
   *       - application/json
   *     responses:
   *       '200':
   *         description: Successful response
   */
  app.post(`${API_PREFIX}/embedding/file`, adminRequired, embeddingFile);

  /**
   * @swagger
   * /v1/admin/login:
   *   post:
   *     summary: Admin login
   *     tags: [Admin]
   *     security:
   *       - adminKey: []
   *     requestBody:
   *      content:
   *       application/json:
   *         schema:
   *           type: object
   *           properties:
   *             username:
   *               description: admin username
   *               type: string
   *               example: admin
   *             password:
   *               description: admin password
   *               type: string
   *               example: admin123
   *     produces:
   *       - application/json
   *     responses:
   *       '200':
   *         description: Successful response
   */
  app.post(`${API_PREFIX}/admin/login`, adminRequired, adminLogin);

  /**
   * @swagger
   * /v1/admin/signup:
   *   post:
   *     summary: Admin signup
   *     tags: [Admin]
   *     security:
   *       - adminKey: []
   *     requestBody:
   *      content:
   *       application/json:
   *         schema:
   *           type: object
   *           properties:
   *             username:
   *               description: admin username
   *               type: string
   *               example: admin
   *             password:
   *               description: admin password
   *               type: string
   *               example: admin123
   *     produces:
   *       - application/json
   *     responses:
   *       '200':
   *         description: Successful response
   */
  app.post(`${API_PREFIX}/admin/signup`, adminRequired, adminSignUp);

  /**
   * @swagger
   * /v1/prompts:
   *   get:
   *     summary: Get all prompts
   *     tags: [Prompts]
   *     security:
   *       - adminJwt: []
   *     produces:
   *       - application/json
   *     responses:
   *       '200':
   *         description: Successful response
   */
  app.get(`${API_PREFIX}/prompts`, jwtMiddlewares, getPrompts);

  /**
   * @swagger
   * /v1/prompts:
   *   post:
   *     summary: Create a new prompt
   *     tags: [Prompts]
   *     security:
   *       - adminJwt: []
   *     produces:
   *       - application/json
   *     requestBody:
   *      content:
   *       application/json:
   *         schema:
   *           type: object
   *           properties:
   *             type:
   *               description: type of the prompt
   *               type: string
   *               example: agentPrompt
   *             prompt:
   *               description: content of the prompt
   *               type: string
   *     responses:
   *       '200':
   *         description: Successful response
   */
  app.post(`${API_PREFIX}/prompts`, jwtMiddlewares, createPrompt);

  /**
   * @swagger
   * /v1/prompts/{id}:
   *   get:
   *     summary: Get a prompt by id
   *     tags: [Prompts]
   *     security:
   *       - adminJwt: []
   *     parameters:
   *       - name: id
   *         description: prompt id.
   *         in: path
   *         required: true
   *         type: string
   *     produces:
   *       - application/json
   *     responses:
   *       '200':
   *         description: Successful response
   */
  app.get(`${API_PREFIX}/prompts/:id`, jwtMiddlewares, getPromptById);

  /**
   * @swagger
   * /v1/prompts/{id}:
   *   put:
   *     summary: Update a prompt by id
   *     tags: [Prompts]
   *     security:
   *       - adminJwt: []
   *     produces:
   *       - application/json
   *     parameters:
   *        - name: id
   *          description: prompt id.
   *          in: path
   *          required: true
   *          type: string
   *     requestBody:
   *      content:
   *       application/json:
   *         schema:
   *           type: object
   *           properties:
   *             type:
   *               description: type of the prompt
   *               type: string
   *               example: agentPrompt
   *             prompt:
   *               description: content of the prompt
   *               type: string
   *     responses:
   *       '200':
   *         description: Successful response
   */
  app.put(`${API_PREFIX}/prompts/:id`, jwtMiddlewares, updatePrompt);

  /**
   * @swagger
   * /v1/prompts/{id}:
   *   delete:
   *     summary: Delete a prompt by id
   *     tags: [Prompts]
   *     security:
   *       - adminJwt: []
   *     parameters:
   *       - name: id
   *         description: prompt id.
   *         in: path
   *         required: true
   *         type: string
   *     produces:
   *       - application/json
   *     responses:
   *       '200':
   *         description: Successful response
   */
  app.delete(`${API_PREFIX}/prompts/:id`, jwtMiddlewares, deletePrompt);

  /**
   * @swagger
   * /v1/reports:
   *   get:
   *     summary: Get all report
   *     tags: [Reports]
   *     security:
   *       - adminJwt: []
   *     produces:
   *       - application/json
   *     responses:
   *       '200':
   *         description: Successful response
   */
  app.get(`${API_PREFIX}/reports`, jwtMiddlewares, getReports);

  /**
   * @swagger
   * /v1/reports/{id}:
   *   get:
   *     summary: Get a report by id
   *     tags: [Reports]
   *     security:
   *       - adminJwt: []
   *     parameters:
   *       - name: id
   *         description: prompt id.
   *         in: path
   *         required: true
   *         type: string
   *     produces:
   *       - application/json
   *     responses:
   *       '200':
   *         description: Successful response
   */
  app.get(`${API_PREFIX}/reports/:id`, jwtMiddlewares, getReportById);

  /**
   * @swagger
   * /v1/logs/{id}:
   *   get:
   *     summary: Get a report log by id
   *     tags: [Logs]
   *     security:
   *       - adminJwt: []
   *     parameters:
   *       - name: id
   *         description: prompt id.
   *         in: path
   *         required: true
   *         type: string
   *     produces:
   *       - application/json
   *     responses:
   *       '200':
   *         description: Successful response
   */
  app.get(`${API_PREFIX}/logs/:id`, jwtMiddlewares, getLogById);


  /**
   * @swagger
   * /v1/usermessages/{id}:
   *   get:
   *     summary: Get a all user messages
   *     tags: [User messages]
   *     security:
   *       - adminJwt: []
   *     produces:
   *       - application/json
   *     responses:
   *       '200':
   *         description: Successful response
   */
  app.get(`${API_PREFIX}/usermessages`, jwtMiddlewares, getUserMessages);

  /**
   * @swagger
   * /v1/usermessages/{id}:
   *   get:
   *     summary: Get a user message by id
   *     tags: [User inputs]
   *     security:
   *       - adminJwt: []
   *     parameters:
   *       - name: id
   *         description: user message id.
   *         in: path
   *         required: true
   *         type: string
   *     produces:
   *       - application/json
   *     responses:
   *       '200':
   *         description: Successful response
   */
  app.get(`${API_PREFIX}/usermessages/:id`, jwtMiddlewares, getUserMessageById);

  app.use(globalErrorHandlerMiddlewares);
};
