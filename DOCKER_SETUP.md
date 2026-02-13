# Docker Setup for Oru Files

This project uses Docker Compose to run the entire application stack: Next.js App, PostgreSQL Database, and pgAdmin.

## Services

### 1. Next.js Application (`app`)
- **URL**: http://localhost:3000
- **Container**: oru-files-app
- **Build**: Uses multi-stage Dockerfile for optimized production build

### 2. PostgreSQL Database (`postgres`)
- **Port**: 5432
- **Database**: oru_files
- **Username**: postgres
- **Password**: postgres
- **Container**: oru-files-postgres

### 3. pgAdmin (`pgadmin`)
- **URL**: http://localhost:5050
- **Email**: admin@orufiles.local
- **Password**: admin
- **Container**: oru-files-pgadmin

## Quick Start

### 1. Build and Start All Services
```bash
docker-compose up -d --build
```

This will:
- Build the Next.js application image
- Start PostgreSQL
- Start pgAdmin
- Start the Next.js app connected to the database

### 2. Check Status
```bash
docker-compose ps
```

### 3. View Logs
```bash
# Follow logs for all services
docker-compose logs -f

# Follow logs for specific service
docker-compose logs -f app
```

## Database Migrations

When running in Docker, the app container might need migrations if they aren't part of the build step (currently `prisma generate` is in build, but `migrate deploy` is not automatically run on startup to avoid production accidents).

To apply migrations to the running docker database:

```bash
# Run migration from your local machine (requires .env pointing to localhost:5432)
npx prisma migrate deploy

# OR run inside the container (if you exec into it)
docker exec -it oru-files-app npx prisma migrate deploy
```

## Stopping Services

```bash
# Stop containers
docker-compose down

# Stop and remove volumes (WARNING: Deletes database data)
docker-compose down -v
```

## Troubleshooting

### App fails to connect to DB
Ensure the `postgres` service is healthy before the app starts. The `docker-compose.yml` already includes a `healthcheck` and `depends_on` condition to handle this.

### Rebuilding the App
If you make code changes, you need to rebuild the image:
```bash
docker-compose up -d --build app
```
