import { expect } from 'chai';
import { OllamaEmbeddingsLoaders } from '../../src/loaders/embeddings/ollama.embeddings.loaders';
import { MistralEmbeddingsLoaders } from '../../src/loaders/embeddings/mistral.embeddings.loaders';

// Helper to replace internal model with a stub
function setInternalModel(instance: any, modelStub: any) {
    instance.model = modelStub;
    (instance as any)._model = modelStub;
}

describe('Embedding loaders', () => {
    it('OllamaEmbeddingsLoaders delegates embedQuery and embedDocuments', async () => {
        const loader = new OllamaEmbeddingsLoaders();
        const calls: any = { query: [], docs: [] };
        const modelStub = {
            embedQuery: async (msg: string) => { calls.query.push(msg); return [1, 2, 3]; },
            embedDocuments: async (msgs: string[]) => { calls.docs.push(msgs); return [[1], [2]]; }
        };
        setInternalModel(loader as any, modelStub);

        const vec = await loader.embedQuery('hello');
        expect(vec).to.deep.equal([1, 2, 3]);
        const mat = await loader.embedDocuments(['a', 'b']);
        expect(mat).to.deep.equal([[1], [2]]);
        expect(calls.query[0]).to.equal('hello');
        expect(calls.docs[0]).to.deep.equal(['a', 'b']);
        expect(loader.getEmbeddingsInterface()).to.equal(modelStub);
    });

    it('MistralEmbeddingsLoaders delegates embedQuery and embedDocuments', async () => {
        const loader = new MistralEmbeddingsLoaders();
        const calls: any = { query: [], docs: [] };
        const modelStub = {
            embedQuery: async (msg: string) => { calls.query.push(msg); return [4, 5]; },
            embedDocuments: async (msgs: string[]) => { calls.docs.push(msgs); return [[3, 3]]; }
        };
        setInternalModel(loader as any, modelStub);

        const vec = await loader.embedQuery('world');
        expect(vec).to.deep.equal([4, 5]);
        const mat = await loader.embedDocuments(['x']);
        expect(mat).to.deep.equal([[3, 3]]);
        expect(calls.query[0]).to.equal('world');
        expect(calls.docs[0]).to.deep.equal(['x']);
        expect(loader.getEmbeddingsInterface()).to.equal(modelStub);
    });
});
