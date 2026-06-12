# Chickenpox React Frontend

This folder contains a React + Vite UI for the chickenpox prediction model.

## What it does

- Upload a skin image from the browser
- Send it to the local FastAPI backend in the project root
- Show the original image, annotated prediction, confidence, and bounding boxes
- Present the result in a clean dashboard layout

## Run it

```powershell
cd frontend
npm install
npm run dev
```

Set `VITE_API_URL` if your API is not running on `http://127.0.0.1:8000`.
