# ZM-shop Docker

## Prerequisites
- Docker Desktop (or Docker Engine) with Docker Compose v2
- No local Node/Mongo/Redis installation required

## Quick start (clean checkout)
1. (Optional) Create env files if you want to override defaults:
   - `backend/.env` (backend secrets/config)
   - `frontend/.env.local` (frontend public config)
   The Compose file provides safe local defaults for a dev run, but you should set real secrets/keys in these files for full functionality.
2. Start the stack:
   ```bash
   docker compose up --build
   ```

Services:
- Frontend: http://localhost:3000
- Backend API: http://localhost:5000
- MongoDB: localhost:27017 (replica set `rs0`, persistent volume)
- Redis: localhost:6379 (cache; backend does not depend on Redis health)

## Notes
- MongoDB runs as a single-node replica set (`rs0`) to preserve existing transaction-based flows in the app. An init service runs once to initialize the replica set.
- Redis is optional. If `REDIS_URL` is unset, the backend disables caching. If Redis is configured but unavailable, the backend still starts and serves requests (MongoDB remains the source of truth); cache failures are treated as misses/logged.
- Configuration is passed via environment variables. Do not bake secrets into images or commit real `.env` files.

## Useful commands
```bash
docker compose up --build      # start dev stack
docker compose down            # stop containers (keeps Mongo/Redis volumes)
docker compose down -v         # stop and remove volumes (wipes local DB/cache data)
docker compose logs -f backend # follow backend logs
```

## Production images (optional)
Both Dockerfiles include `prod` stages:
```bash
docker build --target prod -t zm-shop-backend:prod ./backend
docker build --target prod -t zm-shop-frontend:prod ./frontend
```
(Frontend production build expects the relevant `NEXT_PUBLIC_*` build args/environment to be provided.)