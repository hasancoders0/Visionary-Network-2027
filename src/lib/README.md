# Shared utilities

Place framework setup and small shared utilities here, such as database clients, validation helpers, and error utilities.

The Neon connection client lives under `database/`. Import it only from server code such as Route Handlers or Server Actions. Never import it into a Client Component or expose `DATABASE_URL` to browser code.
