import { expect } from 'chai';
import { MongoatlasStoresLoaders } from '../../src/loaders/stores/mongoatlas.stores.loaders';
import { QdrantStoresLoaders } from '../../src/loaders/stores/qdrant.stores.loaders';
import { EmbeddingSingletons } from '../../src/singletons/embedding.singletons';
import type { Collection, Document } from 'mongodb';

function fakeCollection(docs: any[] = []): Collection<Document> {
    return {
        collectionName: 'test',
        find: () => ({ toArray: async () => docs }) as any,
        bulkWrite: async () => undefined,
    } as unknown as Collection<Document>;
}

describe('Store loaders', () => {
    const originalEmbeddingGet = EmbeddingSingletons.get;

    before(() => {
        // @ts-ignore
        EmbeddingSingletons.get = () => ({
            getEmbeddingsInterface: () => ({}),
            embedDocuments: async (docs: string[]) => docs.map(() => [1, 2]),
            embedQuery: async (_: string) => [9, 9],
        });
        // Silence logger noise if any envs used
        process.env.EMBEDDING_INDEX_NAME = 'embedding';
    });

    after(() => {
        EmbeddingSingletons.get = originalEmbeddingGet;
    });

    it('MongoatlasStoresLoaders.prepare builds docs and returns count', async () => {
        const docs = [{ _id: 1, name: 'a' }, { _id: 2, name: 'b' }];
        const loader = new MongoatlasStoresLoaders(fakeCollection(docs), fakeCollection());
        const count = await loader.prepare();
        expect(count).to.equal(2);
    });

    it('MongoatlasStoresLoaders.store writes embeddings in batches', async () => {
        // Provide docs via prepare() first
        const docs = [{ _id: 1, name: 'a' }, { _id: 2, name: 'b' }];
        // capture bulkWrite payloads
        const col: any = fakeCollection(docs);
        let writes: any[] = [];
        col.bulkWrite = async (ops: any[]) => { writes.push(ops); };
        const loader = new MongoatlasStoresLoaders(col, undefined);
        await loader.prepare();
        await loader.store();
        expect(writes.length).to.be.greaterThan(0);
    });

    it('QdrantStoresLoaders.prepare builds docs and returns count', async () => {
        const docs = [{ _id: 1, name: 'a' }];
        const loader = new QdrantStoresLoaders(fakeCollection(docs), fakeCollection());
        const count = await loader.prepare();
        expect(count).to.equal(1);
    });
});
