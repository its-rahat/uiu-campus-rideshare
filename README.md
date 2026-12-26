# UIU Campus RideShare

**Course:** CSE 3422 (Section C) — Software Engineering Lab 
**Instructor’s Name:** Md. Foysal Ahamed
**Project:** UIU Campus RideShare

## Overview
A campus ride-sharing project proposal for United International University (UIU) students. Currently at the proposal and presentation stage.

## Team Members
- Raisul Islam Rahat (011221491)
- Musfique Uddin Ahmmad (0112330418)
- Md. Nazmul Islam (011221343)
- Md. Nazmus Sakib Noman (0112410251)

## Proposal & Presentation Files
- Proposal PDF and presentation files are available in the `docs/` folder.

## Development workspace

The repository uses npm workspaces. From the repository root, install dependencies once:

```bash
npm install
```

### Mobile app (Expo)

```bash
npm run start --workspace @uiu/mobile
```

Use the Expo terminal menu to open the app on a device or emulator. `npm run android --workspace @uiu/mobile` and `npm run ios --workspace @uiu/mobile` start directly on the corresponding platform.

### Admin app (React + Vite)

```bash
npm run dev --workspace @uiu/admin
```

Vite prints the local URL in the terminal.

### API (Express)

```bash
npm run dev --workspace @uiu/api
```

The API listens on port `3000` by default. It loads `apps/api/.env` and checks its Knex database connection at `http://localhost:3000/health`. See [docs/database.md](docs/database.md) for starting PostGIS, applying migrations, and loading local seed data.

### Type checks

Run the TypeScript checks for every workspace from the repository root:

```bash
npm run typecheck
```
