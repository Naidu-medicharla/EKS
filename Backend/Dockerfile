# Start from a small image that already has Python.
FROM public.ecr.aws/docker/library/python:3.13-slim

WORKDIR /app

# Install libraries first, so Docker can reuse this step when only the code changes.
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY src/ ./src/

# Run as a normal user, not root (safer).
USER 10001

EXPOSE 8000

# 0.0.0.0 = accept connections from outside the container.
CMD ["uvicorn", "app:app", "--app-dir", "src", "--host", "0.0.0.0", "--port", "8000"]
