# Smart Kitchen AI

Recipe recommendation app that turns the ingredients you have into meal suggestions, prioritising food that is about to expire and explaining every recommendation.

## Features
- Enter ingredients (optionally with days to expiry, e.g. `spinach:1`)
- Ranked recipes with match %, calories, protein level
- Waste Reduction and Sustainability scores
- "Recommended because" explanation for each recipe
- Expiring ingredients boost a recipe's rank

## Architecture
| Part | Tech | Port |
|------|------|------|
| `frontend/` | HTML/CSS/JS served by Nginx (proxies `/api` to the backend) | 80 |
| `backend/` | Node.js + Express REST API, in-memory recipe data | 3000 |

## API
- `GET /api/health` returns service status
- `GET /api/recipes` returns all recipes
- `POST /api/recipes` with `{"ingredients":["egg",{"name":"spinach","days":1}]}` returns ranked matches

## Run locally
```bash
docker compose -f docker-compose.local.yml up --build   # or:
cd backend && npm install && npm start                   # API on :3000
```

## CI/CD
`.github/workflows/ci-cd.yml` builds both Docker images, pushes them to GHCR, then deploys to AWS EC2 over SSH and checks `/api/health`.

Required GitHub secrets: `EC2_HOST`, `EC2_USER`, `EC2_SSH_KEY`.

## Submission details
- Project name: Smart Kitchen AI
- GitHub repository: `<paste URL>`
- Frontend URL: `http://<EC2_PUBLIC_IP>`
- Backend API URL: `http://<EC2_PUBLIC_IP>:3000/api/health`
- CI/CD status: `<paste Actions run URL>`
