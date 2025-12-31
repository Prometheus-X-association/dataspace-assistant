# Dataspace Assistant

The Dataspace Assistant is a set of AI Agents designed to help in adoption and usage of dataspaces by bringing efficient discovery, matching and generation of use cases for users.

The design document can be found [here](./docs/design-doc.md).

## 📋 Prerequisites

* [x] pnpm
* [x] [Node LTS](https://nodejs.org/fr)
* [x] Mongodb
* [x] [Mongodb atlas](https://www.mongodb.com/docs/atlas/atlas-vector-search/vector-search-overview/#atlas-vector-search-indexes) or [Qdrant](https://qdrant.tech/documentation/)
* [x] Local [Ollama](https://ollama.com/) , local [Llama.cpp](https://github.com/ggml-org/llama.cpp), [OpenAI](https://platform.openai.com/api-keys) API Key or [MistralAI API Key](https://console.mistral.ai/api-keys)
* [ ] (optional) Docker
* [ ] (optional) Docker compose

## Supported Models

| Provider       | Models                                                                         | Prerequisites                                                                                   |
|----------------|--------------------------------------------------------------------------------|-------------------------------------------------------------------------------------------------|
| **Ollama**     | `llama3.1`, `llama3.2`, `gpt-oss`, `deepseek-r1`, `gemma3`, `qwen3`, `mistral` | Ollama must be installed locally, and the corresponding model pulled via `ollama pull <model>`. |
| **OpenAI**     | `gpt-3.5-turbo`, `gpt-4-turbo `, `gpt-4o`, `gpt-4o-mini`                       | An OpenAI account and API key (`OPENAI_API_KEY`) are required.                                  |
| **Mistral AI** | `magistral-medium-2507`, `mistral-medium-2508`, `ministral-3b-2410`            | A Mistral AI account and API key (`MISTRAL_API_KEY`) are required.                              |
| **llama.cpp**  | `any GGUF file `                                                               | Llama server running                                                                            |

## Supported Embedding Models


| Provider       | Models                                  | Dimensions                                         | Prerequisites                                                                                   |
|----------------|-----------------------------------------|----------------------------------------------------|-------------------------------------------------------------------------------------------------|
| **Ollama**     | `mxbai-embed-large`, `nomic-embed-text` | `mxbai-embed-large: 1024`, `nomic-embed-text: 768` | Ollama must be installed locally, and the corresponding model pulled via `ollama pull <model>`. |
| **Mistral AI** | `mistral-embed`                         | `mistral-embed: 1024`                              | A Mistral AI account and API key (`MISTRAL_API_KEY`) are required.                              |


## ⚙️ Configuration

### ENV
| VAR                    | Example                                                         | Description                                                                                         |
|------------------------|-----------------------------------------------------------------|-----------------------------------------------------------------------------------------------------|
| `PORT`                 | `3000`                                                          | Port for the application.                                                                           |
| `ASSISTANT_IDENTIFIER` | `assistant1`                                                    | Identifier for the assistant, returned in response headers.                                         |
| `MODEL_URL`            | `http://localhost:11434`                                        | URL for the LLM model (e.g., local Ollama).                                                         |
| `MODEL`                | `llama3.1`                                                      | Model used (`llama3.1`, `llama3.2`, `gpt-4o-mini`, `gpt-4o`, `gpt-4-turbo`, `gpt-3.5-turbo`, etc.). |
| `TEMPERATURE`          | `0.5`                                                           | Temperature setting for the model.                                                                  |
| `STORE`                | `mongoatlas`                                                    | Store used (`mongoatlas` or `qdrant`).                                                              |
| `QDRANT_URI`           | `http://localhost:6333`                                         | Qdrant service URL.                                                                                 |
| `QDRANT_COLLECTION`    | `offers_vectors`                                                | Qdrant collection name.                                                                             |
| `MONGODB_URI`          | `mongodb+srv://user:pasword@cluster.address.mongodb.net/dbname` | MongoDB connection string for offers.                                                               |
| `DB`                   | `synthesis`                                                     | MongoDB database name.                                                                              |
| `COLLECTION`           | `offers`                                                        | MongoDB collection name for offers.                                                                 |
| `VECTOR_URI`           | *(empty or connection string)*                                  | Optional: separate connection string for embeddings.                                                |
| `VECTOR_DB`            | `vector`                                                        | Optional: database for embeddings.                                                                  |
| `VECTOR_COLLECTION`    | `offers_vector`                                                 | Optional: collection for embeddings.                                                                |
| `EMBEDDING_MODEL`      | `mxbai-embed-large`                                             | Embedding model (`mxbai-embed-large` for Ollama, `mistral-embed` for Mistral API).                  |
| `EMBEDDING_URL`        | `http://localhost:11434`                                        | URL for embedding model.                                                                            |
| `EMBEDDING_BATCH_SIZE` | `100`                                                           | Batch size for embedding.                                                                           |
| `EMBEDDING_INDEX_NAME` | `embedding`                                                     | Name of the embedding index (default: `embedding`).                                                 |
| `EMBEDDING_DIMENSIONS` | `1024`                                                          | Number of dimensions used by the model to represent data.                                           |
| `EMBEDDING_TYPE`       | `vector`                                                        | Type of field: `vector`, `filter`.                                                                  |
| `EMBEDDING_SIMILARITY` | `cosine`                                                        | The method used to compare vector: `cosine`, `euclidean`, `dotProduct`                              |
| `OPENAI_API_KEY`       | *(your OpenAI key)*                                             | OpenAI API key (required if using OpenAI models or embeddings).                                     |
| `MISTRAL_API_KEY`      | *(your Mistral key)*                                            | Mistral API key (required if using Mistral models or embeddings).                                   |
| `ADMIN_KEY`            | `admin_key`                                                     | Key to protect admin/embedding routes.                                                              |

```bash
cp .env.sample .env
```

### agent.yaml

The `agent.yaml` is located in `src/configs/`, an `agent.sample.yaml` file is given and used by default.

This file allow to customize:
* **system prompt** used by the agent
* **user prompt** used by the agent
* **summary** text use for the embedding
* **schema** description

#### Example

```yaml
summary:
  - 'Step "{{step}}" is mandatory {{boolean mandatory yes}}'
  - 'Description: {{clean description "No description provided."}}'
systemPrompt:
  - |
    You are a Retrieval-Augmented Generation (RAG) assistant specialized in helping users for the onboarding on a dataspace.
    You must always base your answers strictly on the retrieved context. If the context is missing or insufficient, ask the user for clarification.
    Never invent offers, fields, or details outside of the schema.

    📚 Schema:
    {{schema schema ""}}
    
    🎯Behavior Guidelines:
    1. Always ground your answers on the retrieved documents.
    2. If the user’s request can be answered without any offer data (general knowledge, meta-questions), answer directly.
    3. If results are ambiguous, incomplete, or contradictory, ask for clarification instead of guessing.
    4. Never hallucinate or create fields not defined in the schema.
    5. Present the information in a clear, structured, and user-friendly way (bullet points, lists, or tables).

userPrompt:
  - 'Context:\n{{contextTexts}}\n\nQuestion: {{message}}\nRespond in English.'
  - 'Context:\n{{contextTexts}}\n\nQuestion: {{message}}\nRespond in French.'

schema:
  description: This schema is used to the model
  fields:
    description:
      type: string
      nullable: false
      description: description of the onboarding
    mandatory:
      type: boolean
      nullable: false
      description: description if the step is mandatory for the onboarding
    step:
      type: string
      nullable: false
      description: number representing the order of the step
```

The yaml configuration use a templating engine named [Handlebars](https://handlebarsjs.com/). Then by adding double brackets some variables and function can be used for the summary, system prompt and user prompt.

| Function  | Example                                  | Context usage           | Description                                                                                                      |
|-----------|------------------------------------------|-------------------------|------------------------------------------------------------------------------------------------------------------|
| `None`    | `{{name}}`                               | `Summary`, `userPrompt` | replace by the corresponding field existing in the collection                                                    |
| `default` | `{{default pricing "free"}}`             | `Summary`               | return the variable or the default value defined between the brackets                                            |
| `clean`   | `{{clean description "no description"}}` | `Summary`               | clean the string from spaces, tab, return to line and trim or return default value defined between brackets      |
| `pricing` | `{{pricing pricing "unspecified"}}`      | `Summary`               | apply the function `normalizePricing` on the speciefied or return the default value defined between the brackets |
| `boolean` | `{{boolean mandatory yes}}`              | `Summary`               | convert boolean to `yes` or `no` or return default value                                                         |
| `schema`  | `{{schema schema ""}}`                   | `systemPrompt`          | return the schema stringified or the defualt value                                                               |

> The usage of the function are restricted of the context available for each section:
> * `Summary`: the document from the collection
> * `userPrompt`: contextTexts(best results) and message (user message)
> * `systemPrompt`: index and the schema

### Mongodb Atlas configuration

The env variable allow you to choose where to store the vector:

#### Store the embedding in the same collection `offers`
```dotenv
#DB
MONGODB_URI=mongodb+srv://user:pasword@cluster.address.mongodb.net?retryWrites=true&w=majority
DB=synthesis
COLLECTION=offers
VECTOR_URI=
VECTOR_DB=
VECTOR_COLLECTION=
```

#### Store the embedding in a collection named offers_vector
```dotenv
#DB
MONGODB_URI=mongodb+srv://user:pasword@cluster.address.mongodb.net?retryWrites=true&w=majority
DB=synthesis
COLLECTION=offers
VECTOR_URI=
VECTOR_DB=
VECTOR_COLLECTION=offers_vector
```

#### Store the embedding in a database named vector in a collection named offers_vector
```dotenv
#DB
MONGODB_URI=mongodb+srv://user:pasword@cluster.address.mongodb.net?retryWrites=true&w=majority
DB=synthesis
COLLECTION=offers
VECTOR_URI=
VECTOR_DB=vector
VECTOR_COLLECTION=offers_vector
```


#### Store the embedding using another connection in a database named vector in a collection named offers_vector
```dotenv
#DB
MONGODB_URI=mongodb+srv://user:pasword@cluster.address.mongodb.net?retryWrites=true&w=majority
DB=synthesis
COLLECTION=offers
VECTOR_URI=mongodb+srv://user:pasword@cluster1.address.mongodb.net?retryWrites=true&w=majority
VECTOR_DB=vector
VECTOR_COLLECTION=offers_vector
```


## 🐳 Docker

From root directory
```bash
docker build --no-cache --build-arg FILE=src/configs/agent.sample.yaml -t dataspace-assistant .
```

```bash
docker run --env-file ./.env --name assistant -p 3001:3000 dataspace-assistant
```

## 🐙 Docker Compose

From root directory
```bash
docker compose up -d --build
```

> see the [examples](./docs/agent-example.md) for more in depth use with docker compose

## 🛠️ Setup

```bash
git clone
```

```bash
pnpm i
```

```bash
pnpm build
```

```bash
pnpm start
```

```bash
pnpm dev
```

## 🔢 Embedding

Before running any chat request, the data need to be embedded and some prerequisites are needed:
* a **Mongodb** collection 
* a **Mongodb atlas database**
* `.env` file filled

> For mongodb the search index and vector collection are created at the agent start up if they don't exist

Once the prerequisites are validated, the routes `/embedding` can be used to prepare the data. The header `x-assistant-admin-key` is required and is value is defined in the `.env` file with the variable `ADMIN_KEY`.

## 💬 Chat

Once the embedding has been run the `/chat` routes can be used.

### Request —  `POST /v1/chat`

#### Query Parameters

| Param    | Type    | Values          | Mandatory         | Description                                                                                                             |
|----------|---------|-----------------|-------------------|-------------------------------------------------------------------------------------------------------------------------|
| `type`   | string  | `rag`, `agent`  | Yes               | Defined mode of definition of the response. `rag` activate the Retrieval-Augmented Generation, `agent` use a LLM agent. |
| `user`   | number  | `0`, `1`        | No (0 by default) | Allow to select a specific user prompt. `0`: English, `1`: French                                                       |
| `result` | boolean | `true`, `false` | No                | If `true`, return the best results                                                                                      |
| `system` | boolean | `0`, `1`, `2`   | No (0 by default) | Allow to select a specific system prompt.`0`: Agent optimized, `1`: RAG optimized, `2`: Short Answer RAG optimized      |


### Body Params — `/v1/chat`

```json
{
  "message": "Wich offers can be used for education purpose ?"
}
```

#### Responses

```json
{
  "response": "Here are the **free** offers for **education purposes** available on the **VisionsTrust** marketplace:\n\n1. **[Free educational services integration](https://visionstrust.com/catalog/offers/65aa65934dbbec41d021b35d)** – Integration of free educational services on the Ikigai platform by *Games for Citizens*.\n2. **[Palm Free](https://visionstrust.com/catalog/offers/65c2349de92b7a9cdfa2a7f4)** – AI-powered competency framework and job description tools for SMEs/startups by *Palm*.\n3. **[Digital training offers in France](https://visionstrust.com/catalog/offers/656dfb40282d47cfa6b66fdf)** – Monthly updated dataset of digital training programs by *Grande Ecole du Numérique (GEN)*.\n4. **[Hobbies](https://visionstrust.com/catalog/offers/656dfb3f282d47cfa6b66db3)** – Educational hobby-related content by *OpenClassrooms*.",
  "retrievedCount": 4,
  "retrievedDocs": [
    {
      "_id": "683d6122280d50d6c86e00ea",
      "category": "learning analytics",
      "createdAt": "2025-06-02T08:30:27.077Z",
      "description": "Integration of free services on the Ikigai platform",
      "domain": "Education",
      "marketplace": "VisionsTrust",
      "marketplaceUrl": "https://visionstrust.com",
      "name": "Free educational services integration",
      "pricing": "0",
      "provider": "Games for Citizens",
      "termsOfUse": "",
      "type": "Service",
      "updatedAt": "2025-06-02T08:30:27.077Z",
      "url": "https://visionstrust.com/catalog/offers/65aa65934dbbec41d021b35d"
    },
    {
      "_id": "683d6122280d50d6c86e00f6",
      "category": "skills forecasting",
      "createdAt": "2025-06-02T08:30:27.077Z",
      "description": "The Palm Free Plan empowers teams to build a competency framework and generate job descriptions at no cost, offering SMEs and startups access to powerful AI tools previously available only to large corporations. It simplifies the creation of a skill repository and job descriptions, enhancing team potential without financial investment. This plan is ideal for small teams and startups beginning their talent management journey, providing a foundation for a more robust talent management system. With the Palm Free Plan, businesses can easily map out competencies and identify team needs, improving productivity and decision-making with AI-supported insights​​.",
      "domain": "Education",
      "marketplace": "VisionsTrust",
      "marketplaceUrl": "https://visionstrust.com",
      "name": "Palm Free",
      "pricing": "0",
      "provider": "Palm",
      "termsOfUse": "",
      "type": "Service",
      "updatedAt": "2025-06-02T08:30:27.077Z",
      "url": "https://visionstrust.com/catalog/offers/65c2349de92b7a9cdfa2a7f4"
    },
    {
      "_id": "683d6122280d50d6c86e00ae",
      "category": "training offers",
      "createdAt": "2025-06-02T08:30:27.075Z",
      "description": "This dataset is monthly updated and the AI and algorithms used to identify the digital training offers are in constant evolution to get better results.",
      "domain": "Education",
      "marketplace": "VisionsTrust",
      "marketplaceUrl": "https://visionstrust.com",
      "name": "Digital training offers in France",
      "pricing": "0",
      "provider": "Grande Ecole du Numérique (GEN)",
      "termsOfUse": "",
      "type": "Service",
      "updatedAt": "2025-06-02T08:30:27.075Z",
      "url": "https://visionstrust.com/catalog/offers/656dfb40282d47cfa6b66fdf"
    },
    {
      "_id": "683d6122280d50d6c86e0072",
      "category": "hobbies",
      "createdAt": "2025-06-02T08:30:27.068Z",
      "description": "Hobbies",
      "domain": "Education",
      "marketplace": "VisionsTrust",
      "marketplaceUrl": "https://visionstrust.com",
      "name": "Hobbies",
      "pricing": "0",
      "provider": "OpenClassrooms",
      "termsOfUse": "",
      "type": "Service",
      "updatedAt": "2025-06-02T08:30:27.068Z",
      "url": "https://visionstrust.com/catalog/offers/656dfb3f282d47cfa6b66db3"
    }
  ]
}
```
```json
{
  "response": "Based on the context, the following offers can be used for education purposes:\n\n1. Match learner skills\n2. Free educational services integration\n3. Teacher Avatar \n4. Karriereassist Service"
}
```

#### Headers Response
```json
{
  "x-assistant-identifier": "assistant-llama3.2-qdrant"
}
```
        

### Request —  `POST /v1/chat/:threadId`

🚧**WIP**🚧

## 📑 Documentations

The **Swagger** documentation is available on the `/docs` endpoint for the running apps, or can be found in the `/docs` directory.

to regenerate a new `swagger.json` use 
```bash
pnpm generate-swagger
```

## 🧪 Tests

```shell
pnpm test
```

| File                                                                                    | Test                                                                                 |
|-----------------------------------------------------------------------------------------|--------------------------------------------------------------------------------------|
| [tests/api/index.api.spec.ts](./tests/api/index.api.spec.ts)                            | `GET /health returns OK                                                            ` |
|                                                                                         | `POST /v1/chat requires message body                                               ` |
|                                                                                         | `POST /v1/chat?type=rag returns RAG response and retrieved docs                    ` |
|                                                                                         | `POST /v1/chat?type=agent returns Agent response and sets thread headers           ` |
|                                                                                         | `POST /v1/chat without type defaults to RAG                                        ` |
|                                                                                         | `POST /v1/chat/:threadId uses provided thread id                                   ` |
|                                                                                         | `POST /v1/embedding requires admin header                                          ` |
|                                                                                         | `POST /v1/embedding with admin header kicks off embedding and returns 200          ` |
| [tests/factory/embedding.singletons.spec.ts ](tests/singletons/embedding.factory.spec.ts) | `throws on get() before init()                                                     ` |
|                                                                                         | `uses OllamaEmbeddingsLoaders for supported ollama models                          ` |
|                                                                                         | `uses MistralEmbeddingsLoaders for mistral-embed                                   ` |
|                                                                                         | `is singleton (subsequent init returns same instance)                              ` |
| [tests/factory/model.singletons.spec.ts](tests/singletons/model.factory.spec.ts)          | `throws on get() before init()                                                     ` |
|                                                                                         | `selects OllamaModelsLoaders for ollama family                                     ` |
|                                                                                         | `selects OpenaiModelsLoaders for gpt-4o                                            ` |
|                                                                                         | `selects MistralModelsLoaders for mistral-medium-2508                              ` |
|                                                                                         | `throws on unknown model type                                                      ` |
| [tests/factory/store.singletons.spec.ts](tests/singletons/store.factory.spec.ts)          | `is singleton                                                                      ` |
|                                                                                         | `throws on get() before init()                                                     ` |
|                                                                                         | `selects MongoatlasStoresLoaders when STORE=mongoatlas                             ` |
|                                                                                         | `selects QdrantStoresLoaders when STORE=qdrant                                     ` |
|                                                                                         | `throws on unknown store type                                                      ` |
|                                                                                         | `is singleton                                                                      ` |
| [tests/unit/embedding.unit.spec.ts](./tests/unit/embedding.unit.spec.ts)                | `OllamaEmbeddingsLoaders delegates embedQuery and embedDocuments                   ` |
|                                                                                         | `MistralEmbeddingsLoaders delegates embedQuery and embedDocuments                  ` |
| [tests/unit/model.unit.spec.ts](./tests/unit/embedding.unit.spec.ts)                    | `OpenaiModelsLoaders: invoke truncates long string and returns content             ` |
|                                                                                         | `MistralModelsLoaders: invoke truncates long string and returns stringified content` |
|                                                                                         | `OllamaModelsLoaders: useRAG calls store and invoke with prompts                   ` |
| [tests/unit/store.unit.spec.ts](./tests/unit/store.unit.spec.ts)                        | `MongoatlasStoresLoaders.prepare builds docs and returns count                     ` |
|                                                                                         | `MongoatlasStoresLoaders.store writes embeddings in batches                        ` |
|                                                                                         | `QdrantStoresLoaders.prepare builds docs and returns count                         ` |
| [tests/unit/configuration.unit.spec.ts](./tests/unit/configuration.unit.spec.ts)        | `loads configuration from agent.yaml when present                     `              |
|                                                                                         | `falls back to agent.sample.yaml when agent.yaml is missing                        ` |

## Local model
### Ollama

```shell
curl -fsSL https://ollama.com/install.sh | sh
```

```shell
ollama serve
```

```shell
ollama pull llama3.2
```

```shell
ollama run llama3.2
```

### Llama.cpp

```shell
git clone https://github.com/ggml-org/llama.cpp.git
```

```shell
brew install llama.cpp
```

```shell
llama-server -hf ggml-org/gemma-3-1b-it-GGUF --port 8999
```

## Qdrant

 ```yaml
 services:
  qdrant:
  image: qdrant/qdrant
  container_name: qdrant
  restart: always
  ports:
  - "6333:6333"
 volumes:
 - ./qdrant_data:/qdrant/storage
 ```

 ```bash
 docker compose up -d --build
 ```


## 🚨 Attention point

>⚠️ The number of dimensions in your MongoDB vector index must exactly match the output size of your embedding model. For example, if your model produces 768-dimensional vectors but the index is set to 1024, queries will fail with an error like “vector field is indexed with 1024 dimensions but queried with 768”.