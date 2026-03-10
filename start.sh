#!/bin/bash
set -e

echo "Starting Agentic Browser..."

cd /app/backend
python -m uvicorn main:app --host 0.0.0.0 --port 8000 &
BACKEND_PID=$!

cd /app/frontend
npx next start --port 3000 &
FRONTEND_PID=$!

echo "Backend running on :8000"
echo "Frontend running on :3000"

trap "kill $BACKEND_PID $FRONTEND_PID 2>/dev/null" EXIT
wait
