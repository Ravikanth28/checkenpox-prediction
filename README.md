# Chickenpox Prediction App

This workspace now uses a FastAPI model server in the root and a React + Vite frontend in `frontend/`.

## What it does

- Upload a skin image from the browser
- Run the local YOLO model stored in `cnn_model.pt`
- Show the annotated prediction image, confidence scores, and returned boxes
- Keep the frontend separate from the model server for easier maintenance

## Run the API

```powershell
pip install -r requirements.txt
uvicorn app:app --reload
```

## Run the frontend

```powershell
cd frontend
npm install
npm run dev
```

## Notes

- The model in this workspace is a YOLO-style detector with `chickenpox` and `normal` labels.
- The frontend talks to `http://127.0.0.1:8000` by default. Set `VITE_API_URL` in `frontend/.env` if your API runs somewhere else.