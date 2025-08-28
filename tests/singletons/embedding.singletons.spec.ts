import { expect } from 'chai';
import { EmbeddingSingletons } from '../../src/singletons/embedding.singletons';
import { OllamaEmbeddingsLoaders } from '../../src/loaders/embeddings/ollama.embeddings.loaders';
import { MistralEmbeddingsLoaders } from '../../src/loaders/embeddings/mistral.embeddings.loaders';

function resetEmbeddingSingleton() {
    // @ts-ignore
    (EmbeddingSingletons as any).instance = undefined;
}

describe('EmbeddingSingleton', () => {
    afterEach(() => {
        resetEmbeddingSingleton();
    });

    it('throws on get() before init()', () => {
        expect(() => EmbeddingSingletons.get()).to.throw('EmbeddingSingleton not initialized');
    });

    it('uses OllamaEmbeddingsLoaders for supported ollama models', () => {
        process.env.EMBEDDING_MODEL = 'mxbai-embed-large';
        const instance = EmbeddingSingletons.init();
        expect(instance).to.be.instanceOf(OllamaEmbeddingsLoaders);
        expect(EmbeddingSingletons.get()).to.equal(instance);
    });

    it('uses MistralEmbeddingsLoaders for mistral-embed', () => {
        process.env.EMBEDDING_MODEL = 'mistral-embed';
        const instance = EmbeddingSingletons.init();
        expect(instance).to.be.instanceOf(MistralEmbeddingsLoaders);
    });

    it('is singleton (subsequent init returns same instance)', () => {
        process.env.EMBEDDING_MODEL = 'mxbai-embed-large';
        const a = EmbeddingSingletons.init();
        const b = EmbeddingSingletons.init();
        expect(a).to.equal(b);
    });
}); 