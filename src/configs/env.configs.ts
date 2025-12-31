import dotenv from "dotenv";

/**
 * Setup environment
 * @description This function is used to set up the environment from the .env file
 */
export const setupEnvironment = () => {
  dotenv.config();
};
