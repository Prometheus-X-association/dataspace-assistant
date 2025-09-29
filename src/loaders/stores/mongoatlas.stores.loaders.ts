import {ProgressBarHelpers} from "../../helpers/progress-bar.helpers";
import {MongoDBAtlasVectorSearch} from "@langchain/mongodb";
import {Collection, Document, ObjectId} from "mongodb";
import {StoreLoaders} from "../store.loaders";
import {EmbeddingSingletons} from "../../singletons/embedding.singletons";
import {buildSummary} from "../../helpers/summary.helpers";
import {LoggersLibs as Logger} from "../../libs/loggers/loggers.libs";
import fileUpload from "express-fileupload";
import pdf from "pdf-parse";
import pdf2md from "@opendocsg/pdf2md";
import {RecursiveCharacterTextSplitter} from "@langchain/textsplitters";
import {getReportCollection} from "../connections/mongodb.connections.loaders";
import {Document as langChainDocument} from "@langchain/core/documents";

type ChunkType = {
    _id: any,
    pageContent: string,
    metadata: object,
    numpages: number
    fileInfo: object
    fileName: string
}

/**
 * Mongo Atlas Stores Loaders Class
 * @extends StoreLoaders
 * @method prepare
 * @method store
 * @method getRetrieverResult
 * @method getSimilaritySearch
 * @description This class is used to load the Mongo Atlas stores
 */
export class MongoatlasStoresLoaders extends StoreLoaders {
    /**
     * Constructor
     * @description This constructor is used to initialize the Mongo Atlas stores
     * @param collection
     * @param vectorCollection
     */
    constructor(collection: Collection<Document>, vectorCollection?: Collection<Document>) {
        super(collection, vectorCollection);
        this.embeddings = EmbeddingSingletons.get();
    }

    /**
     * Prepare the data
     * @description This method is used to prepare the data from the COLLECTION
     * @return {Promise<number>}
     */
    public async prepare(): Promise<number>{
        try{
            if(!this.collection.collectionName) throw Error('collection not configured')

            const rawDocs = await this.collection.find().toArray();

            for (let i = 0; i < rawDocs.length; i++) {
                const doc = rawDocs[i];
                const text = buildSummary(doc);

                this.docs.push({
                    _id: doc._id,
                    pageContent: text,
                    metadata: {
                        ...doc
                    }
                });
            }

            return rawDocs.length
        } catch(error){
            console.error(error);
            throw error;
        }
    }

    /**
     * Store the data
     * @description This method is used to store the data
     */
    public async store() {
        try {
            if(!this.collection.collectionName) throw Error('Collection not configured')

            const totalBatches = Math.ceil(this.docs.length / 100);

            Logger.debug({ message: `▶️ Import starting in collection ${this.vectorCollection?.collectionName || this.collection.collectionName}...` });

            const updateDocProgressBar = new ProgressBarHelpers(
                "Update MongoAtlas Embedding",
                totalBatches
            );

            for (let i = 0; i < this.docs.length; i += 100) {
                const batch = this.docs.slice(i, i + 100);

                const vectors = await this.embeddings.embedDocuments(
                    batch.map((doc: { pageContent: any; }) => doc.pageContent)
                );

                if(this.vectorCollection){
                    const bulkOps = batch.map((doc: { _id: any; pageContent: string; metadata: object; }, idx: string | number) => ({
                        updateOne: {
                            filter: { _id: doc._id },
                            update: { $set: { embedding: vectors[idx], pageContent: doc.pageContent , ...doc.metadata } },
                            upsert: true,
                        },
                    }));
                    await this.vectorCollection.bulkWrite(bulkOps);
                } else {
                    const bulkOps = batch.map((doc: { _id: any; pageContent: string; metadata: object; }, idx: string | number) => ({
                        updateOne: {
                            filter: { _id: doc._id },
                            update: { $set: { embedding: vectors[idx], pageContent: doc.pageContent } },
                            upsert: true,
                        },
                    }));
                    await this.collection.bulkWrite(bulkOps);
                }

                updateDocProgressBar.update();
            }

            updateDocProgressBar.stop();
            Logger.info({ message: "✅ Import finished !" });
        } catch (error) {
            Logger.error({ message: "⛔ Import failed" });
            console.error(error);
            throw error;
        }
    }

    /**
     * Prepare a file
     * @description This method is used to process a file
     */
    public async prepareFile(file: fileUpload.UploadedFile, metadata?: any) {
        try{
            switch(file.mimetype){
                case 'application/pdf': {
                    Logger.info({ message: "📄 Preparing PDF file" });

                    //Get PDf information + metadata + text
                    const pdfResult = await pdf(file.data);

                    //Get pdf to markdown
                    const markdown = await pdf2md(file.data)

                    //init langchain splitter
                    const splitter = new RecursiveCharacterTextSplitter({
                        chunkSize: 2500,
                        chunkOverlap: 500
                    })

                    //chunks
                    const documents = await splitter.createDocuments([String(markdown)]);

                    //add file info to each chunks
                    for (const document of documents){
                        const doc = {
                            ...document,
                            fileName: file.name,
                            ...(metadata ? metadata : {})
                        };

                        const text = buildSummary(doc);

                        // delete doublon in metadata
                        this.chunks.push({
                            _id: new ObjectId(),
                            pageContent: text,
                            fileInfo: pdfResult.info,
                            fileName: file.name,
                            metadata: {
                                ...doc
                            }
                        });
                    }

                    //return chunks length
                    return this.chunks.length;
                }
                default: {
                    throw Error('mimeType not supported')
                }
            }
        } catch(error){
            Logger.error({ message: "⛔ file preparing failed" });
            throw error;
        }
    }

    /**
     * Store an embedded file
     * @description This method is used to process a file
     */
    public async storeFile() {
        try {
            if(this.chunks.length === 0) throw Error('No file chunked')

            const totalBatches = Math.ceil(this.chunks.length / 10);

            Logger.debug({ message: `▶️ Import starting in collection ${this.vectorCollection?.collectionName || this.collection.collectionName}...` });

            const updateDocProgressBar = new ProgressBarHelpers(
                "Update MongoAtlas File Embedding",
                totalBatches
            );

            for (let i = 0; i < this.chunks.length; i += 10) {
                const batch = this.chunks.slice(i, i + 10);

                //embed all the chunk
                let vectors= [];
                try{
                   vectors = await this.embeddings.embedDocuments(
                        batch.map((doc: { pageContent: any; }) => doc.pageContent)
                    );
                } catch(err){
                    console.error(err)
                }


                if(this.vectorCollection){
                    const bulkOps = batch.map((doc: ChunkType, idx: string | number) => ({
                        updateOne: {
                            filter: { _id: doc._id },
                            update: { $set: { embedding: vectors[idx], ...doc } },
                            upsert: true,
                        },
                    }));
                    await this.vectorCollection.bulkWrite(bulkOps);
                } else {
                    const bulkOps = batch.map((doc: ChunkType, idx: string | number) => ({
                        updateOne: {
                            filter: { _id: doc._id },
                            update: { $set: { embedding: vectors[idx], ...doc } },
                            upsert: true,
                        },
                    }));
                    await this.collection.bulkWrite(bulkOps);
                }

                updateDocProgressBar.update();
            }

            updateDocProgressBar.stop();
            this.chunks = [];
            Logger.info({ message: "✅ Import finished !" });
        } catch (error) {
            Logger.error({ message: "⛔ Import failed" });
            console.error(error);
            throw error;
        }
    }

    /**
     * Get the retriever result
     * @description This method is used to get the retriever result
     * @param message
     * @return {Promise<any>}
     */
    public async getRetrieverResult(message: string): Promise<any> {
        try {
            //get embedding
            const embeddings = EmbeddingSingletons.get();

            //use MongoDBAtlasVectorSearch
            const vectorStore = new MongoDBAtlasVectorSearch(
                embeddings.getEmbeddingsInterface(),
                {
                    collection: this.vectorCollection || this.collection,
                    indexName: process.env.EMBEDDING_INDEX_NAME || "embedding",
                    textKey: "pageContent",
                    embeddingKey: "embedding",
                }
            );

            //use retriever with 5 top document
            const retriever = vectorStore.asRetriever({ k: 5 });

            this.topDocs = await retriever.invoke(message);

            //return if empty
            if (this.topDocs.length === 0) return '';

            //return topdocs pageContent for LLM
            //TODO try stringified
            return this.topDocs
                .map((doc: { pageContent: any; }) => doc.pageContent)
        } catch (error) {
            Logger.error({ message: "⛔ Retrieving failed" });
            throw error;
        }
    }

    /**
     * Get the similarity search
     * @description This method is used to get the similarity search
     * @param message
     * @return {Promise<any>}
     */
    public async getSimilaritySearch(message: string): Promise<any> {
        try {
            Logger.log({ message: "Connecting to MongoDB Atlas Vector Search..." });

            const embeddings = EmbeddingSingletons.get();

            const vectorStore = new MongoDBAtlasVectorSearch(
                embeddings.getEmbeddingsInterface(),
                {
                    collection: this.vectorCollection || this.collection,
                    indexName: "embedding",
                    textKey: "pageContent",
                    embeddingKey: "embedding",
                }
            );

            const k = 20;

            this.topDocs = await vectorStore.similaritySearch(message, k);

            return this.topDocs
                .map((doc: { metadata: unknown; }) => buildSummary(doc.metadata))
        } catch (error) {
            Logger.error({ message: "⛔ Retrieving failed" });
            console.error(error);
            throw error;
        }
    }

    /**
     * Store a chunked report
     * @description This method is used to process a file
     */
    public async storeReport(reportId: string, chunks: string[]) {
        try {
            const embeddings = EmbeddingSingletons.get();

            const collection = await getReportCollection();

            const vectorStore = new MongoDBAtlasVectorSearch(embeddings.getEmbeddingsInterface(), {
                collection,
                indexName: "report_vector",
                textKey: "pageContent",
                embeddingKey: "embedding",
            });

            const docs = chunks.map((c, i) =>
                new langChainDocument({
                    pageContent: c,
                    metadata: { reportId, chunk: i },
                })
            );

            await vectorStore.addDocuments(docs);
            console.log(`✅ ${chunks.length} chunks stockés pour report ${reportId}`);
            Logger.info({ message: "✅ Import finished !" });
        } catch (error) {
            Logger.error({ message: "⛔ Import failed" });
            console.error(error);
            throw error;
        }
    }

    /**
     * ask report
     * @description This method is used to process a file
     */
    public async askReport(reportId: string) {
        try {
            const embeddings = EmbeddingSingletons.get();

            const collection = await getReportCollection();

            const vectorStore = new MongoDBAtlasVectorSearch(embeddings.getEmbeddingsInterface(), {
                collection,
                indexName: "report_vector",
                textKey: "pageContent",
                embeddingKey: "embedding",
            });

            //use retriever with 5 top document
            const retriever = vectorStore.asRetriever({ k: 5 });

            return await retriever.invoke(reportId);
        } catch (error) {
            Logger.error({ message: "⛔ Import failed" });
            console.error(error);
            throw error;
        }
    }
}
