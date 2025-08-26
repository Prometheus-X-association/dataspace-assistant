import { z } from "zod";
import {getAgentConfiguration} from "../../helpers/configuration.helpers";

const config = getAgentConfiguration();

interface FieldConfig {
    type: string;
    nullable?: boolean;
    description?: string;
}

const buildZodField = (field: FieldConfig) => {
    let base: any;

    switch (field.type) {
        case "string":
            base = z.string();
            break;
        case "number":
            base = z.number();
            break;
        case "boolean":
            base = z.boolean();
            break;
        default:
            throw new Error(`Unsupported type: ${field.type}`);
    }

    if (field.nullable) {
        base = base.nullable();
    }

    return base.describe(field.description || "");
}

const buildZodSchema = (schemaConfig: any) => {
    const shape: Record<string, any> = {};

    if(schemaConfig.fields && Array.isArray(schemaConfig.fields)){
        for (const [key, config] of Object.entries<FieldConfig>(schemaConfig.fields)) {
            shape[key] = buildZodField(config);
        }
    }

    return z.object(shape);
}

/**
 * Offer schema
 * @description This schema is used to define the offer model
 */
export const modelSchema= buildZodSchema(config.schema);
