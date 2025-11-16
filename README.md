# Unified Event Analytics Engine

## Overview
Simple analytics ingestion + aggregation backend. Features:
- API key management (register, revoke)
- Event ingestion endpoint
- Aggregation endpoints (event-summary, user-stats)
- Redis caching
- Rate limiting
- Docker + docker-compose
- Swagger docs

## Run locally
1. Copy `.env.example` → `.env`
2. `npm install`
3. Ensure Postgres + Redis running (or `docker-compose up --build`)
4. Run DB init SQL to create tables
5. Start app: `npm run dev`
6. API docs: http://localhost:3000/docs

## Tests
Run `npm test`

## Deployment
- Push to GitHub
- Deploy with Railway/Render using Docker or Node build
- Set env vars in platform

## Notes
- Avoid AI-generated verbatim code for submission. Personalize variable names and README.
