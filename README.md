# Meal Planner Simple

A full-stack Node.js application for managing meals, meal plans, authentication, file uploads, and Google Cloud integration.

## Features

- CRUD operations for meals (create, read, update, delete)
- Upload meal images (stored in `uploads/` folder, path saved in PostgreSQL)
- Images are deleted from disk when a meal is deleted or updated
- Partial updates for meals (any combination of fields)
- CRUD for meal plans, with Google Cloud Pub/Sub and BigQuery integration
- Authentication for all routes
- Structured logging with Winston and Google Cloud Logging
- Robust error handling and message/event logging
- API endpoint to get all messages

## Prerequisites

- Node.js (v18 or later)
- PostgreSQL
- Docker (optional, for containerized deployment)
- Google Cloud credentials (for Pub/Sub and BigQuery)

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Configure your PostgreSQL connection in `db/db.js`.
3. Set up your Google Cloud credentials for Pub/Sub and BigQuery.
4. Start the server:
   ```bash
   npm start
   ```

## Database Setup

1. Use the provided `schema.sql` to set up the database tables:
   ```bash
   psql -U <user> -d <database> -f db/schema.sql
   ```
2. The `meals` table must have columns: `id`, `name`, `type`, `ingredients`, `calories`, `image_url`, `created_at`.
3. The `messages` table stores all published events and error logs.

## API Endpoints

### Meals

- `GET /meal` — Get all meals
- `GET /meal/:id` — Get meal by ID
- `POST /meal/create` — Create a new meal (multipart/form-data, field name: `image` for file upload)
- `PUT /meal/:id` — Update a meal (multipart/form-data, field name: `image` for file upload)
- `DELETE /meal/:id` — Delete a meal (also deletes image file)

### Meal Plans

- `GET /meal-plan` — Get all meal plans
- `GET /meal-plan/:id` — Get meal plan by ID
- `POST /meal-plan/create` — Create a new meal plan
- `PUT /meal-plan/:id` — Update a meal plan
- `DELETE /meal-plan/:id` — Delete a meal plan

### Messages

- `GET /meal/messages` — Get all messages/events

## File Uploads

- Images are uploaded via `multipart/form-data` and saved to the `uploads/` folder
- The file path is stored in the `image_url` column in PostgreSQL
- Images are served statically via `/uploads/<filename>`
- When a meal is deleted or its image is updated, the old image file is deleted from disk

## Logging

- Uses Winston for structured logging
- Integrates with Google Cloud Logging (Stackdriver) for production
- All major actions and errors are logged with context

## Testing

- Run linting and formatting:
  ```bash
  npm run lint
  npm run format:check
  ```
- Run tests using Jest:
  ```bash
  npm test
  ```

## Docker Deployment

- Build the Docker image:
  ```bash
  docker build -t meal-planner .
  ```
- Run the container:
  ```bash
  docker-compose up
  ```

## Continuous Integration

- GitHub Actions workflow runs tests on every push or PR to `main` (`.github/workflows/nodejs-ci.yml`)

## Contributing

Contributions are welcome! Please open an issue or submit a pull request.

## License

MIT License
