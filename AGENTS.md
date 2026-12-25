# UIU Campus RideShare

This repository contains the starter monorepo for the UIU Campus RideShare project, a campus ride-sharing project for United International University (UIU) students. The repository began as a course proposal and presentation; existing material is kept in `docs/`.

## Structure

- `apps/mobile/` — Expo mobile application using TypeScript.
- `apps/admin/` — React and Vite administration application using TypeScript.
- `apps/api/` — Express API using TypeScript. `GET /health` reports service health.
- `packages/shared/` — Shared TypeScript package for code used across workspaces.
- `docs/` — Existing proposal documents and related material.

## Development

Use npm from the repository root. Install dependencies with `npm install` and run all workspace type checks with `npm run typecheck`. App-specific start commands are documented in the root README.

Do not add product features as part of the initial scaffold. Do not use Docker. Keep secrets in local environment files; `.env.example` documents the starter API port.
