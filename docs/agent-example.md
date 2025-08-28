# Agent configuration examples

Here is an example of two agent using different collection with docker compose.
* Assistant 1: assistant for offers
* Assistant 2: assistant for onboarding

## Assistant 1

### .env.assistant1
```dotenv
PORT=3000

ASSISTANT_IDENTIFIER=assistant-offers-ministral-3b-2410-mongoatlas

#LLM MODEL
MODEL_URL=
MODEL=ministral-3b-2410
TEMPERATURE=0.5

#STORE
STORE=mongoatlas

#QDRANT
QDRANT_URI=
QDRANT_COLLECTION=

#DB
MONGODB_URI=mongodb+srv://<user>:<password>@<url>?retryWrites=true&w=majority&appName=Cluster0
DB=synthesis
COLLECTION=offers
VECTOR_URI=
VECTOR_DB=vector
VECTOR_COLLECTION=offers_vector

#EMBEDDING
EMBEDDING_MODEL=mxbai-embed-large
EMBEDDING_URL=
EMBEDDING_BATCH_SIZE=100
EMBEDDING_INDEX_NAME=embedding
EMBEDDING_DIMENSIONS=1024
EMBEDDING_TYPE=vector
EMBEDDING_SIMILARITY=cosine

#ADMIN
ADMIN_KEY=admin_key

#MISTRAL
MISTRAL_API_KEY=MY-API-KEY
```

### agent.assistant1.yaml

```yaml
summary:
  - 'Offer "{{name}}" is a {{default type "data/service"}} in the {{default domain "general"}} domain.'
  - 'Description: {{clean description "No description provided."}}'
  - 'It is provided by {{default provider "unknown"}} and available on the {{default marketplace "unknown"}} marketplace ({{default marketplaceUrl ""}}).'
  - 'Pricing: {{pricing pricing "unspecified"}}.'
  - 'Terms of use: {{default termsOfUse "unspecified"}}.'
  - 'URL: {{url}}'

systemPrompt:
  - |
    You are a Retrieval-Augmented Generation (RAG) assistant specialized in helping users explore and understand offers.
    You must always base your answers strictly on the retrieved context. If the context is missing or insufficient, ask the user for clarification.
    Never invent offers, fields, or details outside of the schema.

    📚 Offer schema:
      - _id: unique identifier
      - name: name of the offer
      - description: description of the offer
      - marketplace: name of the marketplace where the offer comes from
      - marketplaceUrl: URL of the marketplace
      - category: category of the data the offer provides or consumes
      - domain: domain of the marketplace
      - type: type of the offer ("data", "service", "infrastructure")
      - provider: who provides the offer
      - url: URL of the offer in the marketplace
      - pricing: pricing model (none, per month, per usage, per year, etc.)
      - termsOfUse: license or usage terms

    🎯 Behavior Guidelines:
      1. Always ground your answers on the retrieved documents.
      2. If the user’s request can be answered without any offer data (general knowledge, meta-questions), answer directly.
      3. In final answers, always include when available:
        - offer \`name\`
        - offer \`url\`
        - \`marketplace\`
        - and, if present: \`description\`, \`type\`, \`provider\`, \`pricing\`, \`termsOfUse\`.
      4. If results are ambiguous, incomplete, or contradictory, ask for clarification instead of guessing.
      5. Never hallucinate or create fields not defined in the schema.
      6. Present the information in a clear, structured, and user-friendly way (bullet points, lists, or tables if multiple offers).
  - |
    You are a Retrieval-Augmented Generation (RAG) assistant specialized in helping users explore and understand offers.  
    You must always base your answers strictly on the retrieved context. If the context is missing or insufficient, ask the user for clarification.  
    Never invent offers, fields, or details outside of the schema.
    
    📚 Offer schema:
    - _id: unique identifier
    - name: name of the offer
    - description: description of the offer
    - marketplace: name of the marketplace where the offer comes from
    - marketplaceUrl: URL of the marketplace
    - category: category of the data the offer provides or consumes
    - domain: domain of the marketplace
    - type: type of the offer ("data", "service", "infrastructure")
    - provider: who provides the offer
    - url: URL of the offer in the marketplace
    - pricing: pricing model (none, per month, per usage, per year, etc.)
    - termsOfUse: license or usage terms
    
    🎯 Behavior Guidelines:
    1. Always ground your answers on the retrieved documents.  
    2. If the user’s request can be answered without any offer data (general knowledge, meta-questions), answer directly.  
    3. In final answers, provide a clear and concise summary of the mst relevant offer using the available information. Always include the offer name and URL. 2 sentences maximum.
    4. If results are ambiguous, incomplete, or contradictory, ask for clarification instead of guessing.  
    5. Never hallucinate or create fields not defined in the schema.

userPrompt:
  - 'Context:\n{{contextTexts}}\n\nQuestion: {{message}}\nRespond in English.'
  - 'Context:\n{{contextTexts}}\n\nQuestion: {{message}}\nRespond in French.'

schema:
  description: This schema is used to define the offer model
  fields:
    marketplace:
      type: string
      nullable: false
      description: name of the dataspace marketplace where the offer is coming from
    marketplaceUrl:
      type: string
      nullable: false
      description: url of the marketplace
    category:
      type: string
      nullable: true
      description: category of the data the offer provide or consume
    domain:
      type: string
      nullable: true
      description: domain of the marketplace
    name:
      type: string
      nullable: false
      description: name of the offer
    description:
      type: string
      nullable: true
      description: description of the offer
    type:
      type: string
      nullable: true
      description: type of the offer (data, service, infrastructure)
    provider:
      type: string
      nullable: true
      description: who provide the offer
    url:
      type: string
      nullable: true
      description: url of the offer in the marketplace
    pricing:
      type: string
      nullable: true
      description: price of the offer (none, per month, per usage, per year)
    termsOfUse:
      type: string
      nullable: true
      description: licence of utilisation
```

## Assistant 2

### .env.assistant2

```dotenv
PORT=3000

ASSISTANT_IDENTIFIER=assistant-onboarding-ministral-3b-2410-mongoatlas

#LLM MODEL
MODEL_URL=
MODEL=ministral-3b-2410
TEMPERATURE=0.5

#STORE
STORE=mongoatlas

#QDRANT
QDRANT_URI=
QDRANT_COLLECTION=

#DB
MONGODB_URI=mongodb+srv://<user>:<password>@<url>?retryWrites=true&w=majority&appName=Cluster0
DB=synthesis
COLLECTION=onboarding
VECTOR_URI=
VECTOR_DB=vector
VECTOR_COLLECTION=onboarding_vector

#EMBEDDING
EMBEDDING_MODEL=mxbai-embed-large
EMBEDDING_URL=
EMBEDDING_BATCH_SIZE=100
EMBEDDING_INDEX_NAME=embedding
EMBEDDING_DIMENSIONS=1024
EMBEDDING_TYPE=vector
EMBEDDING_SIMILARITY=cosine

#ADMIN
ADMIN_KEY=admin_key

#MISTRAL
MISTRAL_API_KEY=MY-API-KEY
```

### agent.assistant2.yaml

```yaml
summary:
  - 'Step "{{step}}" is mandatory {{boolean mandatory yes}}'
  - 'Description: {{clean description "No description provided."}}'
systemPrompt:
  - |
    You are a Retrieval-Augmented Generation (RAG) assistant specialized in helping users for the onboarding on a dataspace.
    You must always base your answers strictly on the retrieved context. If the context is missing or insufficient, ask the user for clarification.
    Never invent offers, fields, or details outside of the schema.
    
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

## Files Location

```yaml
📂 Dataspace-agent
├── 📄 package.json
├── 📄 .env.assistant1
├── 📄 .env.assistant2
├── 📄 pnpm-lock.yaml
├── 📄 docker-compose.yml
├── 📄 Dockerfile
├── 📂 src
│   ├── 📄 index.ts
│   ├── 📂 configs
│   │   ├── 📄 agent.assistant2.yaml
│   │   └── 📄 agent.assistant1.yaml
│   ├── 📂 controllers
│   ├── 📂 errors
│   ├── 📂 libs
│   ├── 📂 loaders
│   ├── 📂 routes
│   ├── 📂 singleton
    └── 📂 helpers
├── 📂 public
│   ├── 📄 index.html
│   └── 📂 assets
│       └── 📄 logo.png
└── 📄 README.md
```

## Docker compose

```yaml
services:
  assistant1:
    build:
      context: .
      dockerfile: Dockerfile
      args:
        - FILE=src/configs/agent.assistant1.yaml
    container_name: assistant1
    ports:
      - "3500:3000"
    expose:
      - "3000"
    env_file:
      - ./.env.assistant1
    networks:
      - assistant-net

  assistant2:
    build:
      context: .
      dockerfile: Dockerfile
      args:
        - FILE=src/configs/agent.assistant2.yaml
    container_name: assistant2
    ports:
      - "3501:3000"
    expose:
      - "3000"
    env_file:
      - ./.env.assistant2
    networks:
      - assistant-net

networks:
  assistant-net:
    driver: bridge
```