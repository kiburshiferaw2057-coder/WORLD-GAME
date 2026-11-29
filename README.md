# BINGO ET — Unified Repository Package

This merged archive combines the previously developed **BINGO ET** packages into a single repository structure ready to push to a new Git repository:

- `platform-app/`: Full Web client, Android (Java) project files, Node.js REST & WebSocket API, PostgreSQL schema, and Google Play Store checklist.
- `anytime-and-phone-server/`: Serverless/offline-first standalone client (`standalone-client/index.html`) plus Android phone-as-server scripts (`phone-host/termux/`).
- `interactive-studios/`: Self-contained interactive HTML studio/prototype files (when present).

## Quick Start for New Repository
```bash
unzip bingo-et-unified-repo-v2.zip -d bingo-et
cd bingo-et
git init
git add .
git commit -m "Initial commit: BINGO ET unified platform"
```
