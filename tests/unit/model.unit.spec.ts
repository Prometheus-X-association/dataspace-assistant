import { expect } from 'chai';
import { OpenaiModelsLoaders } from '../../src/loaders/models/openai.models.loaders';
import { MistralModelsLoaders } from '../../src/loaders/models/mistral.models.loaders';
import { OllamaModelsLoaders } from '../../src/loaders/models/ollama.models.loaders';
import { StoreSingletons } from '../../src/singletons/store.singletons';

function stubStore() {
    // @ts-ignore
    StoreSingletons.get = () => ({
        getRetrieverResult: async () => ['ctx1', 'ctx2'],
        getSimilaritySearch: async () => ['sim1'],
    });
}

function setInternalModel(instance: any, modelStub: any) {
    (instance as any)._model = modelStub;
}

describe('Model loaders', () => {
    before(() => {
        stubStore();
    });

    it('OpenaiModelsLoaders: invoke truncates long string and returns content', async () => {
        const loader = new OpenaiModelsLoaders();
        loader.contextLength = 100; // small for test
        const called: any[] = [];
        setInternalModel(loader as any, {
            invoke: async (msg: any) => { called.push(msg); return { content: 'ok' }; }
        });
        const long = 'x'.repeat(100000);
        const res = await loader.invoke(long);
        expect(res).to.equal('ok');
        expect(typeof called[0]).to.equal('string');
        expect((called[0] as string).length).to.be.lessThan(100 * 4);
    });

    it('MistralModelsLoaders: invoke truncates long string and returns stringified content', async () => {
        const loader = new MistralModelsLoaders();
        loader.contextLength = 100;
        const called: any[] = [];
        setInternalModel(loader as any, {
            invoke: async (msg: any) => { called.push(msg); return { content: 'mistral' }; }
        });
        const long = 'y'.repeat(100000);
        const res = await loader.invoke(long);
        expect(res).to.equal('mistral');
        expect(typeof called[0]).to.equal('string');
        expect((called[0] as string).length).to.be.lessThan(100 * 4);
    });

    it('OllamaModelsLoaders: useRAG calls store and invoke with prompts', async () => {
        const loader = new OllamaModelsLoaders();
        let invokedWith: any[] = [];
        setInternalModel(loader as any, {
            invoke: async (msgs: any[]) => { invokedWith = msgs; return { text: 'ollama' }; },
            bindTools: () => ({ invoke: async () => ({ content: 'tool' }) }),
        });
        const out = await loader.useRAG('q', 0, 0);
        expect(out).to.equal('ollama');
        expect(Array.isArray(invokedWith)).to.equal(true);
        expect(invokedWith.length).to.be.greaterThan(0);
    });
});
