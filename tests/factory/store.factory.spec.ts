import { expect } from 'chai';
import { StoreFactory } from '../../src/factory/store.factory';
import { MongoatlasStoresLoaders } from '../../src/loaders/stores/mongoatlas.stores.loaders';
import { QdrantStoresLoaders } from '../../src/loaders/stores/qdrant.stores.loaders';
import type { Collection, Document } from 'mongodb';
import { EmbeddingFactory } from '../../src/factory/embedding.factory';

function resetStoreFactory() {
    // @ts-ignore
    (StoreFactory as any).instance = undefined;
}

// Minimal fake Collection implementation for typing
function fakeCollection(name: string): Collection<Document> {
    return {
        collectionName: name,
        find: () => ({ toArray: async () => [] }) as any,
        bulkWrite: async () => undefined,
    } as unknown as Collection<Document>;
}

describe('StoreFactory', () => {
    const originalEmbeddingGet = EmbeddingFactory.get;

    before(() => {
        // Stub EmbeddingFactory.get() because stores call it
        // @ts-ignore
        EmbeddingFactory.get = () => ({
            getEmbeddingsInterface: () => ({}),
            embedDocuments: async (_docs: string[]) => [],
            embedQuery: async (_: string) => [],
        });
    });

    after(() => {
        EmbeddingFactory.get = originalEmbeddingGet;
    });

    afterEach(() => {
        resetStoreFactory();
    });

    it('throws on get() before init()', () => {
        expect(() => StoreFactory.get()).to.throw('StoreFactory not initialized');
    });

    it('selects MongoatlasStoresLoaders when STORE=mongoatlas', () => {
        process.env.STORE = 'mongoatlas';
        const instance = StoreFactory.init(fakeCollection('a'), fakeCollection('v'));
        expect(instance).to.be.instanceOf(MongoatlasStoresLoaders);
    });

    it('selects QdrantStoresLoaders when STORE=qdrant', () => {
        process.env.STORE = 'qdrant';
        const instance = StoreFactory.init(fakeCollection('a'), fakeCollection('v'));
        expect(instance).to.be.instanceOf(QdrantStoresLoaders);
    });

    it('throws on unknown store type', () => {
        process.env.STORE = 'unknown';
        expect(() => StoreFactory.init(fakeCollection('a'), fakeCollection('v'))).to.throw('Unknown store type');
    });

    it('is singleton', () => {
        process.env.STORE = 'mongoatlas';
        const a = StoreFactory.init(fakeCollection('a'), fakeCollection('v'));
        const b = StoreFactory.init(fakeCollection('b'), fakeCollection('w'));
        expect(a).to.equal(b);
    });
}); 