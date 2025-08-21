import {IOffer} from "../libs/models/offer.models.libs";

/**
 * @description normalize price fromm the offer collection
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
 * @description build an optimized summary from an offer document
 * @param doc
 * @return string
 */
export const buildSummary = (doc: IOffer): string => {
    const pricing = normalizePricing(doc.pricing);

    return [
        `Offer "${doc.name}" is a ${doc.type || "data/service"} in the ${doc.domain || "general"} domain.`,
        `Description: ${doc.description ? doc.description.replace(/\s+/g, " ").trim() : "No description provided."}`,
        `It is provided by ${doc.provider || "unknown"} and available on the ${doc.marketplace || "unknown"} marketplace (${doc.marketplaceUrl || ""}).`,
        `Pricing: ${pricing}.`,
        `Terms of use: ${doc.termsOfUse || "unspecified"}.`,
        `URL: ${doc.url}`
    ].join(" ");
}
