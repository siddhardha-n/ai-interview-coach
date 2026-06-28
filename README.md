# InterviewOS

**Your Personal AI Interview Preparation Platform**

InterviewOS is a production-ready SaaS web application for technical interview preparation. It combines **Hindsight persistent memory** with **cascadeflow intelligent model routing** to deliver adaptive AI interview coaching that remembers your weak topics, tracks learning progress, and routes each AI task to the optimal model.

![Next.js](https://img.shields.io/badge/Next.js-15+-black)
![TypeScript](https://img.shields.io/badge/TypeScript-5-blue)
![Hindsight](https://img.shields.io/badge/Hindsight-Memory-purple)
![cascadeflow](https://img.shields.io/badge/cascadeflow-Routing-blue)

## Features

- **Adaptive AI Interviews** — Questions generated from role, difficulty, and your Hindsight memory (weak topics get more practice; improved topics get fewer questions)
- **Persistent Memory** — Hindsight stores every interview: scores, weak/strong topics, mistakes, repeated errors, and feedback across sessions
- **Intelligent Model Routing** — cascadeflow routes tasks to Groq (cheap) or GPT-4o (premium) based on complexity, with budget limits and decision logging
- **AI ATS Resume Scoring** — Real PDF parsing and AI-powered ATS analysis with keyword matching, missing skills, and improvement suggestions
- **Personalized Learning Roadmaps** — Day-by-day study plans generated after every interview (e.g., Day 1: SQL Joins, Day 2: Window Functions)
- **Interview History & Analytics** — Track scores, trends, and topic performance over time
- **Authentication** — Supabase-powered signup, login, logout, and password recovery

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 15+ (App Router) |
| Language | TypeScript |
| Memory | [Hindsight](https://hindsight.vectorize.io) (`@vectorize-io/hindsight-client`) |
| Model Routing | [cascadeflow](https://cascadeflow.ai) (`@cascadeflow/core`) |
| LLM Providers | Groq (Llama 3.3 70B), OpenAI (GPT-4o / GPT-4o-mini) |
| AI SDK | Vercel AI SDK (`ai`, `@ai-sdk/groq`, `@ai-sdk/openai`) |
| Backend | Supabase (Auth + PostgreSQL + Storage) |
| UI | shadcn/ui, Tailwind CSS v4, Framer Motion, Recharts |

## Getting Started

### Prerequisites

- Node.js 18+
- npm or pnpm
- Supabase project
- OpenAI API key
- Groq API key
- Hindsight API key ([sign up free](https://hindsight.vectorize.io))

### 1. Clone and Install

```bash
git clone <your-repo-url>
cd ai-intervw
npm install --legacy-peer-deps
```

### 2. Environment Variables

```bash
cp .env.example .env.local
```

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
NEXT_PUBLIC_APP_URL=http://localhost:3000

# AI Providers
OPENAI_API_KEY=sk-your-openai-key
GROQ_API_KEY=gsk_your-groq-key

# Hindsight Memory
HINDSIGHT_API_URL=https://api.hindsight.vectorize.io
HINDSIGHT_API_KEY=your-hindsight-api-key

# cascadeflow Budget
CASCADE_DAILY_BUDGET_USD=5.00
```

### 3. Database Setup

Run both migrations in your Supabase SQL Editor:

```
supabase/migrations/001_initial_schema.sql
supabase/migrations/002_ai_integration.sql
```

Migration 002 adds `routing_logs`, `learning_roadmaps`, and extended interview columns for AI features.

### 4. Run

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Hindsight Integration

Hindsight provides **persistent long-term memory** per user. Each user gets an isolated memory bank (`bankId = userId`).

### What Gets Remembered

| Memory Type | Stored When | Used When |
|-------------|-------------|-----------|
| Interview scores | After each interview | Adaptive question weighting |
| Weak topics | After each interview | Focus practice areas |
| Strong topics | After each interview | Reduce redundant questions |
| Mistakes & repeated errors | After each interview | Targeted coaching |
| Communication/confidence scores | After each interview | Progress tracking |
| Feedback & suggestions | After each interview | Context for next session |
| Resume ATS results | After resume upload | Cross-session skill gaps |

### Memory Flow

```
Interview Complete
       │
       ▼
  hindsight.retain()  ──→  Memory Bank (userId)
       │                      │
       │                      │  Previous Interviews
       │                      │  Weak Topics, Scores
       │                      │  Mistakes, Progress
       ▼                      │
  Supabase DB                 │
                              │
New Interview Start           │
       │                      │
       ▼                      │
  hindsight.recall()  ◄───────┘
       │
       ▼
  hindsight.reflect()  ──→  Adaptive coaching message
       │                    "Last time SQL Joins were difficult..."
       ▼
  AI question generation (weighted toward weak topics)
```

### Example Adaptive Behavior

**Interview 1:** User struggles with SQL Joins → stored in Hindsight memory.

**Interview 2:** On start, Hindsight reflects:
> "Last time SQL Joins were difficult for you. Let's practice them again before moving to advanced SQL."

If Python improved recently (detected via recall), the AI generates **fewer Python questions** and more questions on weak areas.

### Implementation

```
src/lib/hindsight/memory-service.ts
  ├── retainInterviewMemory()   — store post-interview results
  ├── recallInterviewMemories() — retrieve past context
  ├── reflectOnProgress()       — synthesize adaptive coaching
  └── retainResumeMemory()      — store ATS analysis
```

---

## cascadeflow Integration

cascadeflow provides **intelligent model routing** with speculative execution, quality validation, and cost optimization.

### Model Routing Table

| Task | Model Tier | Provider | Use Case |
|------|-----------|----------|----------|
| Simple HR Questions | Cheap | Groq (Llama 3.3 70B) | Basic screening questions |
| Resume Parsing | Cheap | Groq | Extract resume text/structure |
| Grammar Feedback | Cheap | Groq | Resume grammar review |
| ATS Analysis | Cheap | Groq | Keyword matching, scoring |
| Coding Evaluation | Better | Groq → GPT-4o-mini | Technical answer scoring |
| Question Generation | Better | Groq → GPT-4o-mini | Adaptive interview questions |
| Behavior Analysis | Premium | GPT-4o | Confidence, behavioral signals |
| Communication Analysis | Premium | GPT-4o | Clarity, structure evaluation |
| Final Interview Report | Premium | GPT-4o | Comprehensive feedback + roadmap |

### Routing Flow

```
API Request
     │
     ▼
routeTask(userId, taskType, prompt)
     │
     ├── Check budget (CASCADE_DAILY_BUDGET_USD)
     │
     ├── Map task → tier (cheap/better/premium)
     │
     ├── CascadeAgent.run(prompt)
     │     ├── Try cheap model first
     │     ├── Quality validation
     │     └── Escalate if needed
     │
     ├── Log to routing_logs (Supabase)
     │
     └── Return result
```

### Budget & Logging

- Per-user daily budget enforced via `CASCADE_DAILY_BUDGET_USD` (default $5.00)
- Every routing decision logged to `routing_logs` table:
  - `task_type`, `model_used`, `provider`, `tier`
  - `estimated_cost`, `escalated`, `latency_ms`

### Implementation

```
src/lib/cascadeflow/
  ├── router.ts   — routeTask(), routeTaskJson()
  ├── budget.ts   — daily spend tracking
  └── types.ts    — RoutingTask, ModelTier, RoutingDecision
```

---

## Architecture

```
UI (unchanged)
  │
  ├── interviewService.getQuestions()     ──→ POST /api/interview/questions
  ├── interviewService.generateFeedback() ──→ POST /api/interview/feedback
  └── atsService.analyzeResume()        ──→ POST /api/resume/analyze
                                                │
                                    Server-side AI Pipeline
                                                │
                          ┌─────────────────────┼─────────────────────┐
                          │                     │                     │
                    Hindsight              cascadeflow           Supabase
                    (memory)               (routing)             (persist)
                          │                     │                     │
                    retain/recall          Groq / GPT-4o        interviews
                    reflect                budget + logs        roadmaps
                                                               routing_logs
```

### Folder Structure

```
src/
├── app/api/
│   ├── interview/questions/route.ts   # Adaptive question generation
│   ├── interview/feedback/route.ts    # Multi-stage interview report
│   └── resume/analyze/route.ts        # AI ATS analysis
├── lib/
│   ├── cascadeflow/                   # Model routing engine
│   ├── hindsight/                     # Persistent memory service
│   └── services/
│       ├── interview/
│       │   ├── ai-interview-service.server.ts  # Server AI logic
│       │   ├── index.ts                        # Client API wrapper
│       │   └── types.ts                        # IInterviewService interface
│       └── ats/
│           ├── ai-ats-service.server.ts
│           └── index.ts
supabase/migrations/
  ├── 001_initial_schema.sql
  └── 002_ai_integration.sql
```

---

## Future Improvements

- **Streaming feedback** — Stream interview report generation with real-time progress
- **Voice interviews** — Add speech-to-text for verbal practice sessions
- **Hindsight mental models** — Build structured knowledge graphs per user skill domain
- **cascadeflow Harness** — Enable enforce-mode budget caps and compliance gating in production
- **Cross-user analytics** — Aggregate anonymized weak topic trends for question bank improvement
- **Job description matching** — Tailor interviews and ATS scoring to specific job postings
- **Spaced repetition** — Use Hindsight recall timestamps to schedule optimal review intervals

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start development server |
| `npm run build` | Production build |
| `npm start` | Start production server |
| `npm run lint` | Run ESLint |

## License

MIT
