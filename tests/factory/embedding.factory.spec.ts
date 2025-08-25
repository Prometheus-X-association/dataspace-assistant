import { expect } from 'chai';
import { EmbeddingFactory } from '../../src/factory/embedding.factory';
import { OllamaEmbeddingsLoaders } from '../../src/loaders/embeddings/ollama.embeddings.loaders';
import { MistralEmbeddingsLoaders } from '../../src/loaders/embeddings/mistral.embeddings.loaders';

function resetEmbeddingFactory() {
    // @ts-ignore
    (EmbeddingFactory as any).instance = undefined;
}

describe('EmbeddingFactory', () => {
    afterEach(() => {
        resetEmbeddingFactory();
    });

    it('throws on get() before init()', () => {
        expect(() => EmbeddingFactory.get()).to.throw('EmbeddingFactory not initialized');
    });

    it('uses OllamaEmbeddingsLoaders for supported ollama models', () => {
        process.env.EMBEDDING_MODEL = 'mxbai-embed-large';
        const instance = EmbeddingFactory.init();
        expect(instance).to.be.instanceOf(OllamaEmbeddingsLoaders);
        expect(EmbeddingFactory.get()).to.equal(instance);
    });

    it('uses MistralEmbeddingsLoaders for mistral-embed', () => {
        process.env.EMBEDDING_MODEL = 'mistral-embed';
        const instance = EmbeddingFactory.init();
        expect(instance).to.be.instanceOf(MistralEmbeddingsLoaders);
    });

    it('is singleton (subsequent init returns same instance)', () => {
        process.env.EMBEDDING_MODEL = 'mxbai-embed-large';
        const a = EmbeddingFactory.init();
        const b = EmbeddingFactory.init();
        expect(a).to.equal(b);
    });
}); 