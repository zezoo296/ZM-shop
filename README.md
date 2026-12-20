# ZM-shop

ZM-shop is a full-stack e-commerce application built with **Next.js (frontend)** and **Node.js/Express + MongoDB (backend)**. It includes product/catalog management, authentication (including Google OAuth), cart/wishlist flows, checkout/payment integrations, orders, reviews, and admin/dashboard endpoints.

## Quick Start (Docker)

The fastest way to run the app locally is with Docker Compose.

### Prerequisites
- Docker Desktop (or Docker Engine) with Docker Compose v2

### Run
```bash
docker compose up --build
```

Once started:
- Frontend: http://localhost:3000
- Backend API: http://localhost:5000
- MongoDB: `localhost:27017` (replica set `rs0`, persistent volume)
- Redis: `localhost:6379` (optional cache)

To stop:
```bash
docker compose down
```

To stop and remove local DB/cache volumes:
```bash
docker compose down -v
```

> The Compose setup initializes a single-node MongoDB replica set automatically (`mongo-init-replica`) because the backend uses MongoDB transactions in some flows.

## Docker Services (Development Compose)

| Service | Purpose | Notes |
|---|---|---|
| `frontend` | Next.js dev server | Exposed on port `3000` |
| `backend` | Express API server | Exposed on port `5000`, listens on `0.0.0.0` in container |
| `mongo` | MongoDB database | Persistent `mongo_data` volume, replica set `rs0` |
| `mongo-init-replica` | One-shot replica set init | Runs `rs.initiate()` if needed, then exits |
| `redis` | Cache (optional) | Persistent `redis_data` volume; backend does **not** depend on Redis health |

## Configuration

Configuration is provided via environment variables (Docker Compose passes them to containers). **Do not commit real secrets** to the repository.

### Backend environment variables (common)

Create `backend/.env` if you want to run outside Compose defaults or to provide real credentials.

| Variable | Required | Description |
|---|---:|---|
| `PORT` | No | Backend port (default `5000`) |
| `MONGO_URI` | Yes (non-compose/manual) | MongoDB connection string (Compose default points to local `mongo` service with `replicaSet=rs0`) |
| `REDIS_URL` | No | Redis connection string. If unset, caching is disabled |
| `JWT_SECRET` | Yes | JWT signing secret |
| `JWT_EXPIRES_IN` | No | JWT expiration (e.g. `1d`) |
| `RESET_PASSWORD_EXPIRES_IN` | No | Password reset token/window config used by auth flow |
| `NODE_ENV` | No | `development` / `production` |
| `DEVELOPMENT_URL` | No | Frontend origin for local/dev CORS/use |
| `PRODUCTION_URL` | No | Frontend production origin |
| `BACK_DEVELOPMENT_URL` | No | Backend dev URL |
| `BACK_PRODUCTION_URL` | No | Backend prod URL |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | For Google auth | Google OAuth credentials |
| `GOOGLE_REDIRECT_URI_DEV` / `GOOGLE_REDIRECT_URI_PROD` | For Google auth | OAuth redirect URIs |
| `STRIPE_SECRET_KEY` | For payments | Stripe secret key |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASS` / `EMAIL_FROM` | For email | SMTP/mail settings |
| `CLOUDINARY_CLOUD_NAME` / `CLOUDINARY_API_KEY` / `CLOUDINARY_API_SECRET` | For media uploads | Cloudinary credentials (product images/media) |

> The app may use additional project-specific variables depending on enabled features. Check `backend/` config/controllers/services for the exact integration you are enabling.

### Frontend environment variables

Create `frontend/.env.local` for local overrides.

| Variable | Required | Description |
|---|---:|---|
| `NEXT_PUBLIC_API_URL` | Yes (typical) | Public backend base URL used by browser/client code |
| `NEXT_PUBLIC_LOCAL_URL` | Optional | Local backend URL used by current client/server API helpers |
| `NEXT_PUBLIC_IMAGES_URL` | Optional | Image base URL (if used by frontend) |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | For Google auth UI | Google OAuth client ID |
| `API_URL` | Recommended in Docker | Server-side API URL used by Next.js server-side calls (e.g. `http://backend:5000/api/v1` in Compose) |

## Local Development (Without Docker)

### 1) Backend
```bash
cd backend
npm install
npm run dev
```

Default backend start script: `npm run dev` (nodemon). Production-style start: `npm start`.

### 2) Frontend
```bash
cd frontend
npm install
npm run dev
```

Frontend runs on `http://localhost:3000` by default.

### Local dependencies
If you run without Docker, you must provide:
- A MongoDB instance (replica set required for transaction-backed flows)
- Redis (optional; only for caching)

## Project Structure

```text
.
├── backend/                 # Express API, Mongoose models, controllers, routes, services
│   ├── controllers/
│   ├── models/
│   ├── routes/
│   ├── services/
│   ├── redis/               # Redis client/cache helpers
│   ├── config/
│   ├── app.js
│   ├── server.js
│   └── Dockerfile
├── frontend/                # Next.js app (App Router)
│   ├── app/
│   ├── lib/
│   ├── store/
│   └── Dockerfile
├── docker-compose.yml       # Local/dev stack (frontend, backend, mongo, redis)
└── DOCKER.md                # Docker-specific notes
```

## Tech Stack

### Frontend
- Next.js (App Router)
- React
- Redux Toolkit / React Redux
- TanStack React Query
- Axios
- Tailwind CSS

### Backend
- Node.js + Express
- MongoDB + Mongoose
- Redis (optional caching layer)
- JWT authentication
- Google OAuth (`google-auth-library` / Passport-related deps)
- Stripe
- Cloudinary (media)
- Nodemailer / Mailtrap packages (email delivery)

## Application Modules (Backend API)

The backend mounts versioned API routes under `/api/v1` (see `backend/app.js`), including:
- `/auth` – authentication and account flows
- `/users` – user management
- `/product` – product catalog endpoints
- `/category` – category endpoints
- `/cart` – cart operations
- `/wishlist` – wishlist operations
- `/coupons` – coupon operations
- `/addresses` – user addresses
- `/orders` – order creation/management
- `/payment` / `/stripe` – payment-related endpoints
- `/reviews` / `/admin/reviews/reports` – reviews and moderation/reporting
- `/admin/dashboard` – admin dashboard endpoints
- `/FAQ` – FAQ endpoints

> For exact request/response contracts, refer to the route and controller implementations in `backend/routes/` and `backend/controllers/`.

## Runtime Behavior & Operational Notes

### MongoDB replica set (required)
The backend uses MongoDB transactions in some flows, so MongoDB must run as a replica set. The provided Docker Compose setup handles this automatically with a one-shot init service.

### Redis is optional (cache only)
Redis is used as a performance cache, not as the source of truth.
- If `REDIS_URL` is not set, the backend disables caching and continues normally.
- If Redis is configured but unavailable, the backend still starts and serves requests using MongoDB.
- Cache read failures are treated as cache misses.
- Cache write/invalidation failures are logged and do not fail the main request.
- Redis reconnect attempts are bounded and shutdown is handled gracefully.

### Static assets / uploads
- The backend serves static files from `/images` (mapped to `backend/public/images`).
- Product/media integrations also support Cloudinary-based assets.

## Production Notes

- Dockerfiles include production stages (`prod`) for both frontend and backend.
- The provided `docker-compose.yml` is optimized for local development (bind mounts, dev commands).
- For production deployments:
  - Use production build targets/images
  - Provide real secrets via a secret manager or environment injection
  - Use managed MongoDB/Redis where appropriate
  - Configure CORS/origins, OAuth callbacks, Stripe, SMTP, and Cloudinary for your environment
  - Run behind HTTPS and a reverse proxy/load balancer

Example production image builds:
```bash
docker build --target prod -t zm-shop-backend:prod ./backend
docker build --target prod -t zm-shop-frontend:prod ./frontend
```

## Troubleshooting

- **Mongo transaction errors in local non-Docker setup**: ensure MongoDB is running as a replica set (not standalone).
- **Redis connection errors**: the app should continue without cache; verify `REDIS_URL` only if you want caching enabled.
- **CORS/auth issues in browser**: confirm frontend URL/origin env vars and backend allowed origins match your actual local/prod URLs.
- **Google OAuth/Stripe/Email features not working**: verify the corresponding provider credentials and callback URLs.

## Additional Docs

- Docker details: [`DOCKER.md`](./DOCKER.md)

## License

ISC (see `backend/package.json`).