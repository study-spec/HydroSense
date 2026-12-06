# HydroSense APIs

The backend has two services. Start each in a separate terminal from the
repository root.

## AI service (FastAPI, port 8000)

```powershell
cd backend\ai-service
.\venv\Scripts\python.exe -m uvicorn main:app --host 127.0.0.1 --port 8000
```

Open `http://127.0.0.1:8000/` to check the AI service or
`http://127.0.0.1:8000/health` to check that the model loaded.

## Node API (Express, port 3000)

```powershell
cd backend\node-api
node server.js
```

Open `http://127.0.0.1:3000/` for the Node API or
`http://127.0.0.1:3000/health` to check its connection to the AI service.
