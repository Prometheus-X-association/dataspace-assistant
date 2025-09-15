import Handlebars from "handlebars";
import {getAgentConfiguration} from "./configuration.helpers";

/**
 * @description normalize price from value
 * @param pricing
 * @return string
 */
export const normalizePricing = (pricing: any): string => {
    if (!pricing || pricing.trim() === "") return "free";

    let clean = pricing.toLowerCase().replace(",", ".").trim();

    const match = clean.match(/(\d+(\.\d+)?)/);
    const amount = match ? match[1] : null;

    if (!amount) return pricing;

    if (clean.includes("/mois") || clean.includes("/month")) {
        return `${amount} EUR per month`;
    } else if (clean.includes("€") || clean.includes("eur")) {
        return `${amount} EUR`;
    } else {
        return `${amount} EUR`;
    }
}

/**
 * @description build an optimized summary from a document using the configuration or returning the document stringifies by default
 * @param doc
 * @return string
 */
export const buildSummary = (doc: any): string => {
    //Get yaml configuration
    const config = getAgentConfiguration();

    //Defined Handlebars Helper
    Handlebars.registerHelper("default", function (value, fallback) {
        return value || fallback;
    });

    Handlebars.registerHelper("clean", (value: any, fallback: any) =>
        value ? String(value).replace(/\s+/g, " ").trim() : fallback
    );

    Handlebars.registerHelper("pricing", (value: any, fallback: any) => {
        return normalizePricing(value);
    });

    Handlebars.registerHelper("boolean", (value: any, fallback: any) => {
        return value ? "yes" : "no";
    });

    Handlebars.registerHelper("stringify", (value: any, fallback: any) => {
        return JSON.stringify(value, null, 2);
    });

    //if the config don't contain a summary return the stringifies doc
    if(config?.summary){
        return config?.summary
            .map((template: any) => Handlebars.compile(template)(doc))
            .join(" ");
    } else {
        return JSON.stringify(doc);
    }
}
