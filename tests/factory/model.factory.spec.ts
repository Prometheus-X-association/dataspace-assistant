import { expect } from 'chai';
import { ModelFactory } from '../../src/factory/model.factory';
import { OllamaModelsLoaders } from '../../src/loaders/models/ollama.models.loaders';
import { OpenaiModelsLoaders } from '../../src/loaders/models/openai.models.loaders';
import { MistralModelsLoaders } from '../../src/loaders/models/mistral.models.loaders';
import { StoreFactory } from '../../src/factory/store.factory';

function resetModelFactory() {
    // @ts-ignore
    (ModelFactory as any).instance = undefined;
}

describe('ModelFactory', () => {
    const originalStoreGet = StoreFactory.get;

    before(() => {
        // Stub StoreFactory.get() because model loaders call it in constructor
        // @ts-ignore
        StoreFactory.get = () => ({ /* minimal stub */ });
    });

    after(() => {
        StoreFactory.get = originalStoreGet;
    });

    afterEach(() => {
        resetModelFactory();
    });

    it('throws on get() before init()', () => {
        expect(() => ModelFactory.get()).to.throw('ModelFactory not initialized');
    });

    it('selects OllamaModelsLoaders for ollama family', () => {
        process.env.MODEL = 'llama3.2';
        const instance = ModelFactory.init();
        expect(instance).to.be.instanceOf(OllamaModelsLoaders);
    });

    it('selects OpenaiModelsLoaders for gpt-4o', () => {
        process.env.MODEL = 'gpt-4o';
        const instance = ModelFactory.init();
        expect(instance).to.be.instanceOf(OpenaiModelsLoaders);
    });

    it('selects MistralModelsLoaders for mistral-medium-2508', () => {
        process.env.MODEL = 'mistral-medium-2508';
        const instance = ModelFactory.init();
        expect(instance).to.be.instanceOf(MistralModelsLoaders);
    });

    it('throws on unknown model type', () => {
        process.env.MODEL = 'unknown-x';
        expect(() => ModelFactory.init()).to.throw('Unknown model type');
    });

    it('is singleton', () => {
        process.env.MODEL = 'llama3.1';
        const a = ModelFactory.init();
        const b = ModelFactory.init();
        expect(a).to.equal(b);
    });
}); 