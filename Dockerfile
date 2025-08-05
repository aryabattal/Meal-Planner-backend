# Use a lightweight Node.js image for the build stage
FROM node:lts-alpine AS builder

# Set the working directory
WORKDIR /app

# Copy package.json and package-lock.json first
COPY package.json package-lock.json ./

# Copy the rest of the application files
COPY . .

# Remove the prepare script before installing dependencies to avoid husky errors
RUN npm pkg delete scripts.prepare && npm config set registry https://registry.npmjs.org/ && npm install --omit=dev

# Use a PostgreSQL image as the base for the production stage
FROM postgres:alpine as pgbase

# Install Node.js and other dependencies
RUN apk add --no-cache nodejs npm

# Set the working directory
WORKDIR /app

# Set environment variables for PostgreSQL
ENV PGDATA=/var/lib/postgresql/data
ENV PG_HOST=localhost
ENV PG_PORT=5432
ENV PG_USER=postgres
ENV PG_PASSWORD=1234
ENV PG_DATABASE=onboarding
ENV DATABASE_NAME=onboarding

# Copy only the necessary files from the builder stage
COPY --from=builder /app .

# Expose the port the app runs on
EXPOSE 3000

# Expose PostgreSQL port
EXPOSE 5432

# Add a health check to ensure the container is running
HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:3000/health || exit 1

# Switch to postgres user for running PostgreSQL and app
USER postgres

# Start PostgreSQL in the background, wait for it to be ready, then run db:setup and start the Node app
CMD ["sh", "-c", "\
  if [ ! -s \"$PGDATA/PG_VERSION\" ]; then \
    initdb -D $PGDATA; \
  fi && \
  pg_ctl -D $PGDATA -o \"-c listen_addresses='*'\" -w start && \
  sleep 3 && \
  psql -U $PG_USER -c \"CREATE DATABASE $DATABASE_NAME;\" || true && \
  npm run db:setup && \
  npm start \
"]
