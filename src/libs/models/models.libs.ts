import {
    z,
    ZodBoolean,
    ZodNullable,
    ZodNumber,
    ZodObject,
    ZodString,
} from "zod";
import { getAgentConfiguration } from "../../helpers/configuration.helpers";

const config = getAgentConfiguration();

interface FieldConfig {
    type: string;
    nullable?: boolean;
    description?: string;
}

const buildZodField = (field: FieldConfig) => {
    let base:
        | ZodString
        | ZodNumber
        | ZodBoolean
        | ZodNullable<ZodString | ZodBoolean | ZodNumber>;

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
};

const buildZodSchema = (schemaConfig: Record<string, any>) => {
    const shape: Record<string, any> = {};

    if (schemaConfig?.fields) {
        for (const [key, config] of Object.entries<FieldConfig>(
            schemaConfig.fields,
        )) {
            shape[key] = buildZodField(config);
        }
    }

    return z.object(shape);
};

export function zodSchemaToDoc(schema: ZodObject<any>): string {
    const shape = schema.shape;
    const lines: string[] = [];

    for (const key in shape) {
        let def: any = shape[key];

        const desc = def.description ?? "";
        lines.push(`- ${key}: ${desc}`);
    }

    return lines.join("\n");
}

/**
 * Offer schema
 * @description This schema is used to define the offer model
 */
export const modelSchema = buildZodSchema(config?.schema);
