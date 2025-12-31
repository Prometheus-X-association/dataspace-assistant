import { writeFile } from "fs";
import path from "path";
import swaggerJSDoc from "swagger-jsdoc";
import { OpenAPIOption } from "../configs/openapi.configs";
import { LoggersLibs as Logger } from "../libs/loggers/loggers.libs";

const specs = swaggerJSDoc(OpenAPIOption);

/**
 * Generate swagger
 * @description This function is used to generate the swagger documentation
 */
writeFile(
  path.join(__dirname, "../../docs/swagger.json"),
  JSON.stringify(specs, null, 2),
  (err) => {
    if (err) {
      Logger.error({ message: err.message, location: err.stack });
    }
  },
);
