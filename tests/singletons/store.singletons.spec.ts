import { expect } from 'chai';
import { StoreSingletons } from '../../src/singletons/store.singletons';
import { MongoatlasStoresLoaders } from '../../src/loaders/stores/mongoatlas.stores.loaders';
import { QdrantStoresLoaders } from '../../src/loaders/stores/qdrant.stores.loaders';
import type { Collection, Document } from 'mongodb';
import { EmbeddingSingletons } from '../../src/singletons/embedding.singletons';

function resetStoreSingleton() {
    // @ts-ignore
    (StoreSingletons as any).instance = undefined;
}

// Minimal fake Collection implementation for typing
function fakeCollection(name: string): Collection<Document> {
    return {
        collectionName: name,
        find: () => ({ toArray: async () => [] }) as any,
        bulkWrite: async () => undefined,
    } as unknown as Collection<Document>;
}

describe('StoreSingleton', () => {
    const originalEmbeddingGet = EmbeddingSingletons.get;

    before(() => {
        // Stub EmbeddingSingleton.get() because stores call it
        // @ts-ignore
        EmbeddingSingletons.get = () => ({
            getEmbeddingsInterface: () => ({}),
            embedDocuments: async (_docs: string[]) => [],
            embedQuery: async (_: string) => [],
        });
    });

    after(() => {
        EmbeddingSingletons.get = originalEmbeddingGet;
    });

    afterEach(() => {
        resetStoreSingleton();
    });

    it('throws on get() before init()', () => {
        expect(() => StoreSingletons.get()).to.throw('StoreSingleton not initialized');
    });

    it('selects MongoatlasStoresLoaders when STORE=mongoatlas', () => {
        process.env.STORE = 'mongoatlas';
        const instance = StoreSingletons.init(fakeCollection('a'), fakeCollection('v'));
        expect(instance).to.be.instanceOf(MongoatlasStoresLoaders);
    });

    it('selects QdrantStoresLoaders when STORE=qdrant', () => {
        process.env.STORE = 'qdrant';
        const instance = StoreSingletons.init(fakeCollection('a'), fakeCollection('v'));
        expect(instance).to.be.instanceOf(QdrantStoresLoaders);
    });

    it('throws on unknown store type', () => {
        process.env.STORE = 'unknown';
        expect(() => StoreSingletons.init(fakeCollection('a'), fakeCollection('v'))).to.throw('Unknown store type');
    });

    it('is singleton', () => {
        process.env.STORE = 'mongoatlas';
        const a = StoreSingletons.init(fakeCollection('a'), fakeCollection('v'));
        const b = StoreSingletons.init(fakeCollection('b'), fakeCollection('w'));
        expect(a).to.equal(b);
    });
}); 