import { expect } from 'chai';
import { ModelSingletons } from '../../src/singletons/model.singletons';
import { OllamaModelsLoaders } from '../../src/loaders/models/ollama.models.loaders';
import { OpenaiModelsLoaders } from '../../src/loaders/models/openai.models.loaders';
import { MistralModelsLoaders } from '../../src/loaders/models/mistral.models.loaders';
import { StoreSingletons } from '../../src/singletons/store.singletons';

function resetModelSingleton() {
    // @ts-ignore
    (ModelSingletons as any).instance = undefined;
}

describe('ModelSingleton', () => {
    const originalStoreGet = StoreSingletons.get;

    before(() => {
        // Stub StoreSingleton.get() because model loaders call it in constructor
        // @ts-ignore
        StoreSingletons.get = () => ({ /* minimal stub */ });
    });

    after(() => {
        StoreSingletons.get = originalStoreGet;
    });

    afterEach(() => {
        resetModelSingleton();
    });

    it('throws on get() before init()', () => {
        expect(() => ModelSingletons.get()).to.throw('ModelSingleton not initialized');
    });

    it('selects OllamaModelsLoaders for ollama family', () => {
        process.env.MODEL = 'llama3.2';
        const instance = ModelSingletons.init();
        expect(instance).to.be.instanceOf(OllamaModelsLoaders);
    });

    it('selects OpenaiModelsLoaders for gpt-4o', () => {
        process.env.MODEL = 'gpt-4o';
        const instance = ModelSingletons.init();
        expect(instance).to.be.instanceOf(OpenaiModelsLoaders);
    });

    it('selects MistralModelsLoaders for mistral-medium-2508', () => {
        process.env.MODEL = 'mistral-medium-2508';
        const instance = ModelSingletons.init();
        expect(instance).to.be.instanceOf(MistralModelsLoaders);
    });

    it('throws on unknown model type', () => {
        process.env.MODEL = 'unknown-x';
        expect(() => ModelSingletons.init()).to.throw(`Unknown model: ${process.env.MODEL}`);
    });

    it('is singleton', () => {
        process.env.MODEL = 'llama3.1';
        const a = ModelSingletons.init();
        const b = ModelSingletons.init();
        expect(a).to.equal(b);
    });
}); 