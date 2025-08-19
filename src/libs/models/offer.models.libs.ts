import mongoose, { Document, Schema } from "mongoose";

/**
 * Offer interface
 * @description This interface is used to define the offer model
 */
export interface IOffer extends Document {
    marketplace: string;
    marketplaceUrl: string;
    category: string;
    domain: string;
    name: string;
    description: string;
    type: string;
    provider: string;
    url: string;
    pricing: string;
    termsOfUse: string;
    createdAt: Date;
    updatedAt: Date;
}

/**
 * Offer schema
 * @description This schema is used to define the offer model
 */
const OfferSchema: Schema = new Schema(
    {
        marketplace: { type: String, required: true, index: true },
        marketplaceUrl: { type: String, required: true },
        category: { type: String, default: "" },
        domain: { type: String, default: "" },
        name: { type: String, required: true },
        description: { type: String, default: "" },
        type: { type: String, default: "" },
        provider: { type: String, default: "" },
        url: { type: String, default: "" },
        pricing: { type: String, default: "" },
        termsOfUse: { type: String, default: "" },
    },
    {
        timestamps: true,
        versionKey: false,
    }
);

/**
 * Offer description
 * @description This is the description of the offer
 */
export const offerDescription = {
    marketplace: "name of the dataspace marketplace where the offer coming from",
    marketplaceUrl: "url of the marketplace",
    category: "category of the data the offer provide or consume",
    domain: "domain of the marketplace",
    name: "name of the offer",
    description: "description of the offer",
    type: "type of the offer: data if the offer provide data, service if the offer consume data or infrastructure if the offer transform data",
    provider: "who provide the offer",
    url: "url of the offer in the marketplace",
    pricing: "price of the offer can be none, empty, per month, per usage, per year",
    termsOfUse: "licence of utilisation",
}
    
OfferSchema.index({ url: 1, marketplace: 1 }, { unique: true });

export const OfferModel = mongoose.model<IOffer>("Offer", OfferSchema);