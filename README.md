# Amar Hussaini Portfolio

## Local setup

Install dependencies with `npm install`. To enable the AI assistant, create a
`.env.local` file from `.env.example` and set `GEMINI_API_KEY` to a Google
Gemini API key. The portfolio pages work without this key, but assistant
responses return a service-unavailable error until it is configured.

## Development and verification

- `npm run dev` starts the development server.
- `npm run lint` checks the source with ESLint.
- `npm run build` creates the production build.
- `npm run start` serves the production build.

Do not commit `.env.local` or other environment files containing credentials.
