# Folio frontend

React and Vite client for the document assistant.

## Run locally

```sh
npm install
npm run dev
```

The frontend expects the FastAPI backend at `http://localhost:8000` by default. To use another API URL, set `VITE_API_BASE_URL` in a local `.env` file, for example:

```text
VITE_API_BASE_URL=http://localhost:8000
```

Authentication uses the backend's HttpOnly cookies, so API requests include credentials. For a production deployment, configure the backend's allowed CORS origin to match the deployed frontend and serve both over HTTPS.

## Checks

```sh
npm run lint
npm run build
```
