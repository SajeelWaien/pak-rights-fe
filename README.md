# Pak‑Rights Frontend (pak‑rights‑fe)

## Overview
This directory contains a minimal **Next.js** frontend that streams AI‑generated legal answers from the **pak‑rights** FastAPI backend.

- The UI lets you type a question.
- When you submit, the app sends a `POST /chat/stream` request to the backend.
- Responses are received via a streaming HTTP response (Server‑Sent Events style) and displayed incrementally.

## Prerequisites
- **Node.js** (v18 or newer) – you can install it via `nvm`, `n`, or the official installer.
- **npm** (comes with Node).
- The **pak‑rights** backend must be running (default URL `http://localhost:8000`).
  ```bash
  uvicorn pak-rights.app.main:app --reload
  ```

## Setup
1. Open a terminal in the repository root (the folder that also contains `pak-rights`).
2. Install dependencies:
   ```bash
   cd pak-rights-fe
   npm install
   ```
   This creates `node_modules/` and prepares the Next.js app.

## Development
Run the development server:
```bash
npm run dev
```
It will start on **http://localhost:3000** and automatically reload when you edit source files.

## Production Build
```bash
npm run build   # compile the app
npm start       # start the compiled server (listens on PORT env var, defaults to 3000)
```

## Configuration
The frontend reads the backend URL from the environment variable `NEXT_PUBLIC_API_URL`. By default it points to `http://localhost:8000`. To change it, edit `.env.local` (which is ignored by Git) or set the variable in your shell before running the app:
```bash
NEXT_PUBLIC_API_URL=http://my‑backend:8000 npm run dev
```

## How It Works
- **pages/index.js** – renders a textarea for the question and shows the `ChatStreamer` component once a question is submitted.
- **components/ChatStreamer.js** – uses the browser `fetch` API with a `ReadableStream` reader to consume the streaming response from `/chat/stream`. It parses each SSE‑style `data:` line, appends `content` to the displayed answer, and handles `type: "done"` and `type: "error"` events.
- Errors (network issues, non‑2xx responses, server‑side errors) are shown in red.
- When the stream finishes, a button appears to let you ask another question.

## FAQ
**Q: My terminal has `node`/`npm` but the assistant says they are missing.**
A: The sandboxed execution environment used by the assistant does not inherit your local PATH. It only has a limited set of tools (pwsh, git, etc.). However, the generated source files are ready for you to run on your own machine. Simply follow the steps above in your own terminal.

**Q: The frontend cannot reach the backend (CORS error).**
A: The backend already allows `http://localhost:3000` via the `CORS_ORIGINS` environment variable. If you run the frontend on a different host/port, add that origin to the backend’s `CORS_ORIGINS`.

**Q: I get a `404` on `/chat/stream`.**
A: Ensure the backend is running and listening on the port specified in `NEXT_PUBLIC_API_URL`. The default for the repository is `8000`.

---

You can now start the backend, then the frontend, and interact with the AI chat!
