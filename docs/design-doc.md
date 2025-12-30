# Dataspace Assistant – Design Document

Dataspace Assistant is a set of AI Agents targetted to help adoption and usage for dataspaces.

The Dataspace Report Agent is an AI Agent enabling the generation of Dataspace related use cases and reports for organizations and users wanting to discover how the dataspace can benefit them and their data / service products.

The Dataspace Search Agent is an RAG Agent enabling search across offers of dataspaces; facilitating discovery and relevant search of offers for specific needs of users with a RAG approach.

Both are LLM Model agnostic and implement a LangChain / LangGraph workflow alongside several custom tools to get the most relevant context for the agent responses.

## Technical usage scenarios & Features

### Features/main functionalities

Report Agent:

- **AI-Powered Report Generation**: Generates comprehensive dataspace reports tailored to organization needs
- **Contextual Understanding**: Analyzes user's organization, data products, services, and ongoing projects
- **Dataspace Knowledge Base**: Leverages RAG (Retrieval Augmented Generation) with MongoDB vector search for domain-specific knowledge
- **Offer Discovery**: Integrates with Dataspace Search Agent to find relevant dataspace offers
- **Use Case Synthesis**: Creates practical, organization-specific dataspace use cases
- **LLM Agnostic**: Works with multiple LLM providers (default: Mistral AI)
- **Web Research**: Augments context with real-time web search for AI/data project information

Search Agent:

- **Federated Catalogue Search**: Searches across dataspace offers from multiple sectors using semantic matching
- **RAG-Based Retrieval**: Uses MongoDB vector search to match user queries with relevant offers
- **Offer Embedding**: Embeds offer metadata (title, description, keywords, sector) for semantic search
- **Query Understanding**: Interprets natural language queries to extract search intent
- **Relevance Ranking**: Returns offers ranked by semantic similarity to user query
- **Multi-Sector Support**: Discovers offers across different dataspace sectors (skills, mobility, etc.)
- **Bulk Import**: Supports CSV import for offer catalogue management

### Technical usage scenarios

**Scenario 1: New Organization Onboarding**

- Organization wants to understand how dataspace can benefit their operations
- User provides details about their data products and AI projects
- Agent generates customized report with relevant building blocks and use cases

**Scenario 2: Project Feasibility Analysis**

- Organization planning a data-sharing initiative
- Agent searches for similar dataspace offers and provides recommendations
- Generates report on applicable dataspace standards and connectors

**Scenario 3: Dataspace Offer Discovery**

- User searches for "machine learning datasets in healthcare sector"
- Search Agent performs semantic search across federated catalogue
- Returns ranked list of relevant offers with metadata (provider, sector, format)
- User can explore offer details and access endpoints

## Requirements

**Functional requirements:**

**Report Agent**:

- **FR01**: The agent MUST accept user input describing their organization, data products, services, and projects
- **FR02**: The agent MUST retrieve relevant dataspace knowledge from a vector database using semantic search
- **FR03**: The agent MUST generate organization-specific dataspace use cases based on user context
- **FR04**: The agent MUST integrate with the Dataspace Search Agent to discover relevant offers
- **FR05**: The agent MUST produce structured reports including:
  - Why dataspace is relevant to the organization
  - Applicable building blocks
  - Example use cases
  - Relevant dataspace offers
- **FR06**: The agent SHOULD support multiple LLM providers
- **FR07**: The agent SHOULD augment context with web search for current AI/data project information
- **FR08**: The agent MUST handle errors gracefully and provide fallback responses

**Search Agent**:

- **FR09**: The agent MUST accept natural language queries for dataspace offers
- **FR10**: The agent MUST perform semantic search across a federated catalogue of offers
- **FR11**: The agent MUST support bulk import of offers via CSV with automatic embedding
- **FR12**: The agent MUST embed offer metadata (title, description, keywords, sector) for vector search
- **FR13**: The agent MUST return offers ranked by semantic relevance to user query
- **FR14**: The agent MUST support filtering by sector, format, publisher, and other metadata
- **FR15**: The agent SHOULD provide offer details including endpoints and conformance standards
- **FR16**: The agent MUST handle multi-sector queries across the federated catalogue

## Integrations

### Direct Integrations with Other BBs

**Integration with the Prometheus-X Catalogue:** The Dataspace Assistant should be able to search for offers, projects, participants and resources within catalogues through a standardized API known by the Assistant.

### Integration with the Data Space Connector

N/A

## Relevant Standards

### Protocol Standards

- **LangChain/LangGraph**: Agent workflow orchestration framework
- **OpenAI API Standard**: Compatible LLM API interface (used by Mistral and others)
- **REST API**: Standard HTTP-based communication for tool integrations

### Data Format Standards

- **JSON**: Primary data format for agent inputs/outputs
- **Markdown**: Report output format for human readability
- **Vector Embeddings**: High-dimensional vectors for semantic search (MongoDB Atlas)

### Mapping to DSSC Data Space Reference Architecture Model

N/A - Dataspace Agents are a new layer.

## Input / Output Data

**Report Agent:**

**Input Data:**

- User messages describing:
  - Organization profile and industry
  - Data products and services offered
  - AI/ML projects and initiatives
  - Current data-sharing challenges
  - Desired dataspace capabilities

**Output Data:**

- Structured dataspace report (Markdown format) containing:
  - Executive summary of dataspace relevance
  - Applicable dataspace building blocks
  - Organization-specific use cases
  - Relevant dataspace offers from federated catalogue
  - Implementation recommendations
  - Next steps for dataspace adoption

**Search Agent:**

**Input Data:**

- Natural language search queries (e.g., "healthcare datasets for ML training")
- Optional filters:
  - Sector (skills, mobility, healthcare, etc.)
  - Publisher/provider
  - Keywords/tags

**Output Data:**

- Ranked list of relevant offers with:
  - Offer ID, title, and description
  - Provider/publisher information
  - Sector and keywords
- Metadata: total results, query understanding, search time

## Architecture

```mermaid
graph TB
    subgraph "Dataspace Agents"
        reportAgent[Report Agent Runtime<br/>Node.js/TS<br/>LangChain + LangGraph]
        searchAgent[Search Agent Runtime<br/>Node.js/TS<br/>LangChain + LangGraph]
    end

    subgraph "External Services"
        llm[LLM Provider<br/>Mistral AI<br/>Embedding + Generation]
        websearch[Web Search Tool<br/>Tavily API]
    end

    subgraph "Data Storage"
        knowledgeDB[(Knowledge Base<br/>MongoDB Atlas<br/>Dataspace Concepts)]
        offerDB[(Offer Catalogue<br/>MongoDB Atlas<br/>Embedded Offers)]
    end

    user[User] -->|Report Query| reportAgent
    user <-->|Search Query / Results| searchAgent

    reportAgent -->|RAG Query| knowledgeDB
    searchAgent -->|Embed Offers| llm
    reportAgent -->|Generate Report| llm
    reportAgent -->|Search Context| websearch
    reportAgent -->|Get Offers| searchAgent

    searchAgent -->|Vector Search| offerDB
    searchAgent -->|Results| reportAgent

    llm -->|Vectors| offerDB
```

### Architecture Components

1. **Report Agent Runtime**: Node.js/TypeScript application using LangChain and LangGraph for report generation workflow
2. **Search Agent Runtime**: Node.js/TypeScript application using LangChain and LangGraph for offer search and retrieval
3. **Knowledge Base (MongoDB Atlas)**: Vector database with dataspace concepts, building blocks, and best practices
4. **Offer Catalogue (MongoDB Atlas)**: Vector database with embedded dataspace offers from federated catalogue
5. **LLM Provider**: Model-agnostic interface (default: Mistral AI) for embeddings and text generation
6. **Web Search Tool**: External API (e.g., Tavily) for real-time web research

## Dynamic Behaviour

The sequence diagrams present the workflow of the Dataspace Report Agent & the Dataspace Search Agent.

```mermaid
---
title: Dataspace Report Generation Agent
---

sequenceDiagram
    participant usr as User
    participant agent as Agent
    participant mongodb as Knowledge Database<br>(MongoDb)
    participant llm as LLM
    participant websearch as Web Search Tool
    participant chatbot as Dataspace Search Agent

    usr-)agent:Define org & projects
    agent-)websearch:Search AI / Data Projects for the user
    websearch--)agent:Augment context with search results
    agent-)mongodb:Get relevant knowledge (RAG)
    mongodb--)agent:Relevant results (chunks)
    agent-)llm:Generate dataspace use case
    llm--)agent:Use case
    agent-)chatbot:Search for relevant dataspace offers
    chatbot--)agent:Dataspace Synthesis offers result
    agent-)llm:Generate Dataspace Report
    llm--)agent:Dataspace Report
    agent--)usr:Dataspace report
```

```mermaid
---
title: Dataspace Search Agent
---

sequenceDiagram
    participant admin as Admin
    participant usr as User
    participant agent as Search Agent
    participant llm as LLM
    participant offerdb as Offer Database<br>(MongoDB)

    Note over admin,offerdb: Offer Import & Embedding
    admin-)agent: Import offers
    agent-)llm: Generate embeddings for offers
    llm--)agent: Offer vectors
    agent-)offerdb: Store offers with embeddings
    offerdb--)admin: Import complete

    Note over usr,agent: User Search Flow
    usr-)agent: Search query (e.g., "ML datasets healthcare")
    agent-)llm: Generate query embedding
    llm--)agent: Query vector
    agent-)offerdb: Vector similarity search
    offerdb--)agent: Ranked offers
    agent-)llm: Synthesize results
    llm--)agent: Formatted response
    agent--)usr: Offer results with relevance scores
```

## Configuration and deployment settings

### Prerequisites

- Node.js 18+ and npm/pnpm
- MongoDB Atlas account with Atlas Search enabled
- Mistral AI API key (or other LLM provider)
- Tavily API key (or alternative web search provider)

### Deployment Options

- **Docker**: Use provided Dockerfile for containerized deployment
- **Cloud**: Deploy to any Compute Instance using the source code

### Error Scenarios

#### LLM Errors

- **Rate Limiting**: Implement exponential backoff and retry logic
- **API Failures**: Fallback to cached responses or degraded functionality
- **Token Limits**: Chunk long inputs and summarize context

#### Database Errors

- **Connection Failures**: Retry with exponential backoff, queue requests
- **Search Index Unavailable**: Return basic keyword search results
- **Vector Search Timeout**: Return partial results with warning

#### Integration Errors

- **Web Search Unavailable**: Skip web augmentation, proceed with knowledge base only
- **Dataspace Search Agent Down**: Generate report without offer recommendations
- **Network Timeouts**: Implement circuit breaker pattern

#### Uncontrolled Third Party Errors

- Log errors for monitoring and alerting
- Return user-friendly error messages
- Provide graceful degradation of service

## Third Party Components & Licenses

### Core Dependencies

| Component           | Version | License    | Purpose                       |
| ------------------- | ------- | ---------- | ----------------------------- |
| LangChain           | ^0.1.x  | MIT        | Agent orchestration framework |
| LangGraph           | ^0.1.x  | MIT        | Workflow state management     |
| Mistral AI SDK      | Latest  | Apache 2.0 | LLM provider integration      |
| MongoDB Node Driver | ^6.x    | Apache 2.0 | Database connectivity         |
| Tavily SDK          | Latest  | MIT        | Web search functionality      |
| TypeScript          | ^5.x    | Apache 2.0 | Type-safe development         |
| Node.js             | 18+     | MIT        | Runtime environment           |

### License Compliance

- All dependencies use permissive open-source licenses (MIT, Apache 2.0)
- No GPL or copyleft licenses that would require source disclosure
- Commercial use permitted for all components

## Interoperability & Compatibility Matching

### Compatibility Matrix for Efficient Matching

To enable efficient and meaningful matchmaking between dataspace offers and requests, the Dataspace Assistant should identify and compare key dimensions of compatibility. The following matrix outlines the main aspects to be considered:

| Dimension | Example Values / Notes | Matching Considerations |
| --- | --- | --- |
| Standards Compliance | IDS, GAIA-X, DSSC, custom APIs | Are standards compatible or mappable? |
| Data Formats | JSON, CSV, XML, Parquet, proprietary | Is data format interoperable? |
| Business Models | Subscription, pay-per-use, freemium, open data | Are business models compatible? |
| Pricing Models | Fixed, tiered, usage-based, free | Can pricing be aligned or negotiated? |
| Access Protocols | REST, GraphQL, SFTP, custom | Are protocols supported on both sides? |
| Licensing | Open, commercial, restricted, custom | Are licenses compatible? |
| Sector/Domain | Healthcare, Mobility, Skills, Energy | Is sector/domain relevant? |
| Language/Localization | EN, FR, DE, multi-language | Is localization a barrier? |
| Data Quality/Trust | Certified, self-declared, unknown | Is trust level sufficient? |
| Update Frequency | Real-time, daily, monthly, static | Is update cadence compatible? |
| Contact/Support | Named contact, generic support, none | Is there a clear contact point? |

The agent should use this matrix to:

- Identify and highlight compatibility and incompatibility between offers and requests
- Provide a compatibility score or qualitative assessment
- Suggest possible mitigations for mismatches (e.g., data transformation, negotiation)

### Requirements for Contact & Information Extraction

To facilitate successful matchmaking and follow-up, the agent CAN:

- **Extract and present contact information**: Use LLM-based analysis to extract contact details (name, email, phone, organization) from offer descriptions and metadata.
- **Leverage structured and unstructured data**: Combine explicit contact fields with information inferred from free-text descriptions.
- **Lookup and enrich contact data**: Where contact info is missing or incomplete, the agent SHOULD attempt to:
  - Search external sources (web, company directories, LinkedIn, etc.)
  - Use APIs or plugins to fetch additional contact details
  - Suggest next steps for contacting the provider (e.g., via platform messaging)
- **Present actionable contact options**: Clearly display how to reach the person in charge of the offer, including fallback options if direct contact is unavailable.

These requirements ensure that users can not only discover compatible offers, but also efficiently initiate collaboration or negotiation with the relevant parties.


## Test specification

### Test plan

#### Unit Tests

**Report Agent:**

- **Knowledge Base Retrieval**: Verify vector search returns relevant documents
- **LLM Integration**: Mock LLM responses and validate prompt construction
- **Web Search Tool**: Test search query formatting and result parsing
- **Report Generation**: Validate report structure and required sections

**Search Agent:**

- **Offer Embedding**: Verify CSV import and embedding generation
- **Vector Search**: Test semantic similarity ranking of offers
- **Query Understanding**: Validate natural language query processing
- **Filtering**: Test sector, format, and metadata filters

#### Integration Tests

**Report Agent:**

- **End-to-End Flow**: Test complete report generation from user input to output
- **MongoDB Connection**: Verify database connectivity and query execution
- **Search Agent Integration**: Test offer discovery workflow
- **Error Handling**: Simulate failures in each component

**Search Agent:**

- **Bulk Import**: Test CSV upload and batch embedding process
- **Cross-Agent Communication**: Test Report Agent → Search Agent queries
- **Error Handling**: Test graceful degradation when offers unavailable

#### Performance Tests

**Report Agent:**

- **Response Time**: Report generation should complete within 60 seconds
- **Concurrent Requests**: Support at least 10 concurrent report generations
- **Vector Search**: Query response time < 500ms for 95th percentile

**Search Agent:**

- **Search Latency**: Offer search should complete within 2 seconds
- **Bulk Import**: Should process 1000+ offers in < 5 minutes
- **Concurrent Searches**: Support at least 50 concurrent search queries
- **Vector Search**: Query response time < 300ms for 95th percentile

#### Test Coverage Goals

- Minimum 80% code coverage
- All critical paths tested
- Error scenarios covered

### Test Data

- Sample organization profiles (5-10 different industries)
- Mock knowledge base with 10+ dataspace concepts
- Sample offer catalogue with 100+ offers across multiple sectors (skills, mobility, healthcare)
- Test queries covering various search intents (specific datasets, services, cross-sector)

### Partnerships & Roles

**Visions**:

- Agent development and implementation
- LangChain/LangGraph workflow design
- MongoDB integration and vector search optimization
- LLM provider integration (Mistral AI)

### Usage in the dataspace

**Primary Use Cases**:

**Report Agent:**

1. **Onboarding Assistant**: Help new organizations understand dataspace benefits and identify relevant services
2. **Education Platform**: Provide contextual information about dataspace concepts and building blocks
3. **Integration Advisor**: Recommend specific dataspace connectors and protocols for user scenarios
4. **Feasibility Analysis**: Generate reports on dataspace adoption opportunities for specific projects

**Search Agent:**

1. **Offer Discovery**: Enable users to find dataspace offers using natural language queries
2. **Cross-Sector Search**: Discover complementary datasets and services across different sectors
3. **Matchmaking**: Connect data consumers with relevant data providers in the dataspace

**Target Users**:

- Data space coordinators and administrators
- Business analysts evaluating dataspace adoption
- Technical architects planning dataspace integration
- Product managers seeking data collaboration opportunities
- Data consumers searching for specific datasets or services
- Data providers wanting to understand demand for their offers

**Deployment Scenarios**:

- Embedded in dataspace portals and marketplaces (both agents)
- Standalone chatbot interface for dataspace consultation (Report Agent)
- Search API service for catalogue discovery (Search Agent)
- Integration with catalogue browsing interfaces (Search Agent)
- Report generation service for business intelligence (Report Agent)

**Value Proposition**:

- **Report Agent**: Reduces time to understand dataspace relevance (from hours to minutes), provides personalized recommendations, bridges gap between technical specs and business needs
- **Search Agent**: Enables semantic discovery of offers, reduces search time from browsing to instant results, improves offer visibility across federated catalogues
- **Combined**: Accelerates dataspace adoption through guided discovery and intelligent matchmaking
