import express from 'express';
import request from 'supertest';
import { expect } from 'chai';
import { loadRoutes } from '../../src/routes/v1/index.router';
import { ModelSingletons } from '../../src/singletons/model.singletons';
import { StoreSingletons } from '../../src/singletons/store.singletons';

function createApp() {
    const app = express();
    app.use(express.json());
    loadRoutes(app);
    return app;
}

describe('API routes', () => {
    const originalModelGet = ModelSingletons.get;
    const originalStoreGet = StoreSingletons.get;

    const mockStore: any = {
        topDocs: [
            { metadata: { id: 'doc1' } },
            { metadata: { id: 'doc2' } },
        ],
        prepare: async () => 2,
        store: async () => undefined,
    };

    const mockModel: any = {
        useRAG: async (_message: string, _system: number, _user: number) => ({ text: 'rag-response' }),
        useAgent: async (_message: string, _system: number, _user: number, _threadId?: string) => ({ text: 'agent-response' }),
    };

    before(() => {
        // Ensure necessary env vars for middleware/headers
        process.env.ADMIN_KEY = process.env.ADMIN_KEY || 'secret';
        process.env.ASSISTANT_IDENTIFIER = 'test-assistant';

        // Stub factories
        // @ts-ignore
        ModelSingletons.get = () => mockModel;
        // @ts-ignore
        StoreSingletons.get = () => mockStore;
    });

    after(() => {
        // Restore singleton methods
        ModelSingletons.get = originalModelGet;
        StoreSingletons.get = originalStoreGet;
    });

    it('GET /health returns OK', async () => {
        const app = createApp();
        const res = await request(app).get('/health');
        expect(res.status).to.equal(200);
        expect(res.body).to.deep.equal({ status: 'OK' });
    });

    it('POST /v1/chat requires message body', async () => {
        const app = createApp();
        const res = await request(app)
            .post('/v1/chat?type=rag')
            .send({});
        expect(res.status).to.equal(400);
        expect(res.body).to.have.property('error');
    });

    it('POST /v1/chat?type=rag returns RAG response and retrieved docs', async () => {
        const app = createApp();
        const res = await request(app)
            .post('/v1/chat?type=rag&system=1&user=2')
            .send({ message: 'hello' });
        expect(res.status).to.equal(200);
        expect(res.headers['x-assistant-identifier']).to.equal('test-assistant');
        expect(res.body).to.have.property('response');
        expect(res.body.response).to.deep.equal({ text: 'rag-response' });
        expect(res.body).to.have.property('retrievedCount', 2);
        expect(res.body).to.have.property('retrievedDocs');
        expect(res.body.retrievedDocs).to.be.an('array').with.length(2);
    });

    it('POST /v1/chat?type=agent returns Agent response and sets thread headers', async () => {
        const app = createApp();
        const res = await request(app)
            .post('/v1/chat?type=agent')
            .send({ message: 'hello' });
        expect(res.status).to.equal(200);
        expect(res.headers['x-assistant-identifier']).to.equal('test-assistant');
        expect(res.headers).to.have.property('x-thread-id');
        expect(res.body.response).to.deep.equal({ text: 'agent-response' });
    });

    it('POST /v1/chat without type defaults to RAG', async () => {
        const app = createApp();
        const res = await request(app)
            .post('/v1/chat')
            .send({ message: 'hello' });
        expect(res.status).to.equal(200);
        expect(res.body.response).to.deep.equal({ text: 'rag-response' });
    });

    it('POST /v1/chat/:threadId uses provided thread id', async () => {
        const app = createApp();
        const res = await request(app)
            .post('/v1/chat/thread-123')
            .send({ message: 'follow-up' });
        expect(res.status).to.equal(200);
        expect(res.headers['x-assistant-identifier']).to.equal('test-assistant');
        expect(res.headers['x-thread-id']).to.equal('thread-123');
        expect(res.body.response).to.deep.equal({ text: 'agent-response' });
    });

    it('POST /v1/embedding requires admin header', async () => {
        const app = createApp();
        const res = await request(app).post('/v1/embedding');
        expect(res.status).to.equal(401);
        expect(res.body).to.have.property('error', 'Unauthorized');
    });

    it('POST /v1/embedding with admin header kicks off embedding and returns 200', async () => {
        const app = createApp();
        //set the env key
        process.env.ADMIN_KEY = 'secret';
        const res = await request(app)
            .post('/v1/embedding')
            .set('x-assistant-admin-key', 'secret');
        expect(res.status).to.equal(200);
        expect(res.body).to.have.property('total_docs', 2);
    });
});
