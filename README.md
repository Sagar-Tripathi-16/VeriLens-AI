# VeriLens AI

**Live Application:** [VeriLens AI](https://verilens-ai-seven.vercel.app/)

### Agentic Evidence Verification Platform

**Don't just trust the answer. Verify the evidence.**

VeriLens AI is a full-stack, agentic AI application that investigates factual claims through automated research, evidence retrieval, structured assessment and citation-grounded verification.

Rather than relying solely on an LLM's internal knowledge, VeriLens decomposes input into independently verifiable claims, retrieves relevant external evidence and orchestrates multiple specialized AI agents to generate transparent verification reports.

---

## Overview

Traditional LLM responses can contain unsupported assertions, hallucinations and outdated information. VeriLens AI explores an alternative approach in which factual claims are investigated against retrieved external evidence before conclusions are presented.

The system combines agentic workflows, deterministic validation, concurrent execution and bounded research to deliver structured, explainable assessments while explicitly acknowledging uncertainty.

## Key Features

- **Atomic Claim Extraction** — Decomposes articles, statements and compound sentences into independently verifiable factual claims.
- **Multi-Agent Orchestration** — Specialized agents handle claim extraction, research planning, evidence evaluation and critical review.
- **Adaptive Research** — Performs additional targeted research when available evidence is insufficient and the investigation budget permits.
- **Concurrent Claim Processing** — Investigates multiple claims concurrently through reusable LangGraph workflows.
- **Evidence-Grounded Verification** — Provides source links, supporting excerpts and assessment explanations.
- **Structured Output Validation** — Validates model-generated responses and rejects invalid evidence references and unsupported quotations.
- **Fault-Tolerant Execution** — Preserves successfully validated assessments during partial failures.
- **Real-Time Investigation Tracking** — Streams investigation progress using Server-Sent Events (SSE).
- **Persistent Investigation History** — Stores and retrieves previous investigations.
- **Report Export** — Provides a persistent, responsive report view with browser Print / Save PDF and structured JSON exports.
- **Interactive Demo** — Explore a prerecorded investigation without consuming live API resources.

---

## System Architecture

```mermaid
flowchart TD
    A[React Frontend] --> B[Express REST API]
    B --> C[LangGraph Orchestrator]
    C --> D[Claim Extraction Agent]
    D --> E[Concurrent Claim Investigations]
    E --> F[Research Planning Agent]
    F --> G[Tavily Search API]
    G --> H[Evidence Processing]
    H --> I[Evidence Evaluation Agent]
    I --> J[Structured Output Validation]
    J --> K[Critic Agent]
    K --> L{Additional Research Required?}
    L -->|Yes - Within Budget| F
    L -->|No| M[Verdict Finalization]
    M --> N[Report Aggregation]
    N --> O[MongoDB Atlas]
    N --> P[Verification Report]
    B -->|SSE| A
```

The architecture separates probabilistic LLM reasoning from deterministic application logic, allowing the system to enforce validation rules, execution limits and recovery policies independently of model-generated decisions.

## Agentic Workflow

| Agent | Responsibility |
|---|---|
| Claim Extractor | Identifies and normalizes independently verifiable claims |
| Research Planner | Generates targeted evidence retrieval queries |
| Evidence Evaluator | Assesses the relationship between retrieved evidence and individual claims |
| Critic | Reviews evidence sufficiency and determines whether additional research is necessary |

LangGraph coordinates these agents using stateful workflows, conditional routing and reusable claim investigation subgraphs.

## Verification Outcomes

VeriLens supports multiple assessment outcomes rather than forcing every claim into a binary true-or-false classification.

| Verdict | Description |
|---|---|
| Supported | Retrieved evidence supports the claim |
| Contradicted | Retrieved evidence contradicts the claim |
| Partially Supported | Evidence supports only part of the claim |
| Conflicting Evidence | Relevant evidence presents opposing conclusions |
| Insufficient Evidence | Available evidence does not justify a conclusive verdict |
| Not Verifiable | The statement cannot reasonably be investigated as a factual claim |
| Interrupted | An operational failure prevented a complete assessment |

Operational failures are explicitly distinguished from genuine evidence insufficiency.

---

## Engineering Highlights

### Evidence Validation and Grounding

Model-generated assessments are validated against retrieved evidence identifiers and excerpts. Invalid references and quotations are excluded rather than accepted as factual support.

### Fault-Tolerant Assessment Recovery

Individual malformed assessments do not necessarily invalidate an entire claim investigation.

The recovery mechanism preserves valid assessments, attempts targeted repair and permits conservative finalization when sufficient validated evidence remains and additional safeguards are satisfied.

Incomplete evidence coverage is explicitly disclosed in the final report.

### Bounded Agentic Execution

Research is constrained through configurable execution budgets to prevent uncontrolled agent loops, excessive API consumption and unnecessarily expensive investigations.

| Resource | Default Limit |
|---|---:|
| Input length | 1500 characters |
| Claims per investigation | 3 |
| Search requests | 15 |
| LLM requests | 24 |
| Evidence items per claim | 8 |
| Additional research rounds | 2 |
| Investigation timeout | 120 seconds |
| Investigations per user per day | 2 |

### Provider Failure Handling

The system incorporates bounded retries, provider error classification, partial result preservation and graceful termination for external service failures.

### Security and Reliability

- JWT-based authentication with HTTP-only cookies
- Password hashing
- Server-side input and structured output validation
- Per-user and global API usage limits
- Investigation ownership checks
- Server-side credential management
- Evidence deduplication
- Controlled concurrency and execution timeouts

---

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React, Vite, Tailwind CSS |
| State Management | Redux Toolkit |
| Backend | Node.js, Express.js |
| Agent Orchestration | LangGraph.js |
| Large Language Model | Google Gemini |
| Evidence Retrieval | Tavily Search API |
| Database | MongoDB Atlas, Mongoose |
| Validation | Zod |
| Authentication | JWT, bcrypt |
| Real-Time Communication | Server-Sent Events |
| Reporting | Print-ready PDF reports, JSON export |
| Version Control | Git, GitHub |

## Project Structure

```text
VeriLens-AI/
├── backend/
│   ├── src/
│   │   ├── agents/
│   │   ├── config/
│   │   ├── graph/
│   │   ├── models/
│   │   ├── services/
│   │   ├── validators/
│   │   ├── app.js
│   │   ├── server.js
│   │   └── demo.js
│   ├── tests/
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   └── package.json
└── README.md
```

---

## Getting Started

### Prerequisites

- Node.js
- npm
- MongoDB Atlas account
- Google Gemini API key
- Tavily API key

### 1. Clone the Repository

```bash
git clone https://github.com/Sagar-Tripathi-16/VeriLens-AI.git
cd VeriLens-AI
```

### 2. Configure the Backend

```bash
cd backend
npm install
```

Create a `.env` file using the provided `.env.example` template.

```env
PORT=5000
NODE_ENV=development

MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_secure_jwt_secret

FRONTEND_URL=http://localhost:5173

GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=your_supported_gemini_model_id

TAVILY_API_KEY=your_tavily_api_key
```

Use a valid Gemini API model identifier rather than its display name.

Additional investigation limits and usage budgets can be configured through the environment template. The workspace reads effective claim, input and daily-run limits from the authenticated `/api/usage` endpoint. Daily allowances reset at midnight UTC.

Recommended public defaults are 3 claims, 8 evidence items per claim and 2 concurrent claim workflows. A legacy `MAX_CONCURRENT_CLAIMS=3` setting remains accepted but is capped at 2. Gemini requests remain serialized within a backend process. Deploy one backend worker instance; distributed recovery and cancellation are not implemented.

The investigation report route is `/investigations/:id/report`. It retrieves the saved investigation after reload and provides a print-ready layout with selected evidence (up to three sources per claim). Full retrieved evidence remains available in the workspace and JSON export. PDF saving depends on the browser's print dialog.

Start the backend:

```bash
npm start
```

### 3. Configure the Frontend

Open a separate terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the application at:

```text
http://localhost:5173
```

### 4. Run Tests

Backend:

```bash
cd backend
npm test
npm run test:graph
```

Frontend:

```bash
cd frontend
npm test
npm run build
```

### CLI Investigation

The backend also provides a command-line interface for directly testing the investigation engine.

```bash
npm run demo -- "Python is a statically typed programming language."
```

---

## Sample Investigation

**Input:**

> The human heart has four chambers. The speed of light in a vacuum is approximately 300,000 kilometres per second. MongoDB is a relational database. India launched Chandrayaan-3 in 2023. The Sun revolves around the Earth.

**Observed Results:**

| Claim | Verdict |
|---|---|
| The human heart has four chambers | Supported |
| Speed of light is approximately 300,000 km/s | Supported |
| MongoDB is a relational database | Contradicted |
| India launched Chandrayaan-3 in 2023 | Supported |
| The Sun revolves around the Earth | Contradicted |

### Observed Execution Metrics

| Metric | Result |
|---|---:|
| Claims processed | 5/5 |
| Retrieved evidence items | 40 |
| Search requests | 10 |
| Model calls | 18 |
| Execution time | Approximately 36 seconds |
| Interrupted assessments | 0 |
| Expected verdicts matched | 5/5 |

This represents one successful live acceptance test, not a comprehensive accuracy benchmark.

---

## Report Generation

Each investigation produces a structured evidence report containing:

- Original investigation input
- Individual claim verdicts
- Supporting and contradicting evidence
- Source references and retrieved quotations
- Assessment explanations
- Investigation metrics
- Evidence coverage and limitations

Reports can be exported as a print-ready PDF for human consumption or as JSON for programmatic analysis and integration.

## Design Decisions

- **LangGraph over linear LLM chains:** Enables conditional routing, stateful execution and adaptive research.
- **Deterministic validation over unrestricted model autonomy:** Enforces evidence integrity and execution constraints.
- **Concurrent claim investigations:** Reduces unnecessary sequential processing.
- **Bounded research budgets:** Balances evidence quality, latency and API consumption.
- **SSE over WebSockets:** Supports one-directional investigation progress streaming without unnecessary communication complexity.
- **MongoDB for persistence:** Accommodates nested investigation results and variable evidence structures.

## Limitations

VeriLens AI is an evidence investigation assistant, not an authoritative fact-checking service.

- Assessment quality depends on retrieved evidence and model reasoning.
- Retrieved excerpts may omit important context from original documents.
- Source credibility and independence cannot always be established automatically.
- Claim extraction may occasionally omit or incorrectly decompose propositions.
- External API availability and rate limits can interrupt investigations.
- Conclusive verdicts are not guaranteed for every claim.

Users should independently review original sources before relying on an assessment.

## Learning Objectives

This project was developed to explore practical engineering concepts in modern generative AI applications:

- Agentic AI and multi-agent orchestration
- Stateful graph-based workflows
- Conditional execution and adaptive research
- Evidence-grounded LLM reasoning
- Structured output validation
- Concurrent processing
- Fault tolerance and partial failure recovery
- API resource management
- Real-time full-stack communication

## Project Status

**Version:** 0.9.1

Core implementation, live acceptance testing and
production deployment completed.

- Frontend hosted on Vercel
- Backend hosted on Render
- Database hosted on MongoDB Atlas

## Author

**Sagar Tripathi**

Information Science and Engineering | NMIT, Bengaluru

Interests: Generative AI, Agentic AI, Full-Stack Development and Software Engineering.

[GitHub](https://github.com/Sagar-Tripathi-16)

---

*VeriLens AI — Building AI systems that investigate, validate and explain, rather than simply generate.*
