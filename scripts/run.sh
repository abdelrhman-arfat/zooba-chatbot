#!/usr/bin/env bash
set -euo pipefail

# Single-command runner to start the full stack with Docker Compose
# Usage: ./scripts/run.sh [--down] [--logs]

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

case "${1:-}" in
  --down)
    docker compose down --remove-orphans
    exit 0
    ;;
  --logs)
    docker compose logs -f app worker
    exit 0
    ;;
  -h|--help)
    cat <<'EOF'
Usage: ./scripts/run.sh [option]

  (no args)   Bootstrap .env, start Docker Compose stack, and wait until ready
  --down      Stop the Docker Compose stack
  --logs      Tail app and worker logs
EOF
    exit 0
    ;;
esac

command -v docker >/dev/null 2>&1 || { echo "Docker is required" >&2; exit 1; }
docker info >/dev/null 2>&1 || { echo "Docker daemon is not running. Start Docker Desktop first." >&2; exit 1; }

# Clean macOS AppleDouble files so Docker BuildKit never fails on xattr
find . \( -path ./node_modules -o -path ./.git \) -prune -o -name '._*' -delete 2>/dev/null || true

if [[ ! -f .env ]]; then
  cp .env.example .env
  echo "Created .env from .env.example"
fi

# Ensure GEMINI_API_KEY is non-empty so app/worker containers boot (replace with your real key in .env for AI features)
ENV_GEMINI_KEY="$(grep -E '^GEMINI_API_KEY=' .env | head -n1 | cut -d'=' -f2- | tr -d '\r' || true)"
if [[ -z "$ENV_GEMINI_KEY" ]]; then
  node -e '
    const fs = require("fs");
    let content = fs.readFileSync(".env", "utf8");
    if (/^GEMINI_API_KEY=.*$/m.test(content)) {
      content = content.replace(/^GEMINI_API_KEY=.*$/m, "GEMINI_API_KEY=dummy-e2e-placeholder");
    } else {
      content += "\nGEMINI_API_KEY=dummy-e2e-placeholder\n";
    }
    fs.writeFileSync(".env", content);
  '
  echo "Note: GEMINI_API_KEY was empty in .env — set a placeholder so containers start. Add your real key to .env for AI chat/embeddings."
fi

pick_free_port() {
  node -e '
    const net = require("net");
    const preferred = Number(process.argv[1]);
    function tryPort(port) {
      const srv = net.createServer();
      srv.unref();
      srv.on("error", () => tryPort(port + 1));
      srv.listen({ port, host: "0.0.0.0" }, () => {
        srv.close(() => console.log(port));
      });
    }
    tryPort(preferred);
  ' "$1"
}

export APP_PORT="${APP_PORT:-3000}"
if [[ "$APP_PORT" == "3000" ]]; then
  APP_CONTAINER_ID="$(docker compose ps -q app 2>/dev/null || true)"
  APP_OWN_PORT=""
  if [[ -n "$APP_CONTAINER_ID" ]]; then
    APP_OWN_PORT="$(docker port "$APP_CONTAINER_ID" 3000/tcp 2>/dev/null | grep -E ':3000$' || true)"
  fi
  if [[ -z "$APP_OWN_PORT" ]] && ! node -e '
    const net = require("net");
    const srv = net.createServer();
    srv.on("error", () => process.exit(1));
    srv.listen({ port: 3000, host: "0.0.0.0" }, () => srv.close(() => process.exit(0)));
  '; then
    echo "Error: Port 3000 is already in use by another process:"
    lsof -nP -iTCP:3000 -sTCP:LISTEN 2>/dev/null || true
    echo "Stop the process using port 3000 and run ./scripts/run.sh again."
    exit 1
  fi
fi
export MONGO_PORT="${MONGO_PORT:-$(pick_free_port 27017)}"
export REDIS_PORT="${REDIS_PORT:-$(pick_free_port 6379)}"
export QDRANT_PORT="${QDRANT_PORT:-$(pick_free_port 6333)}"
export QDRANT_GRPC_PORT="${QDRANT_GRPC_PORT:-$(pick_free_port $((QDRANT_PORT + 1)))}"
BASE_URL="http://127.0.0.1:${APP_PORT}"

BUILD_FLAG=""
APP_CREATED_AT="$(docker image inspect -f '{{.Created}}' ai-fci-project-app 2>/dev/null || true)"
if [[ "${1:-}" == "--build" ]] || [[ -z "$APP_CREATED_AT" ]] || ! docker image inspect ai-fci-project-worker >/dev/null 2>&1; then
  BUILD_FLAG="--build"
else
  # Auto-rebuild if any source file is newer than the existing Docker image
  NEEDS_REBUILD="$(node -e '
    const fs = require("fs");
    const path = require("path");
    const imgTime = Date.parse(process.argv[1]);
    if (Number.isNaN(imgTime)) { console.log("1"); process.exit(0); }
    const roots = ["app", "components", "lib", "worker", "embed", "messages", "styles", "types", "utils", "docker", "package.json", "next.config.ts"];
    function hasNewer(p) {
      if (!fs.existsSync(p)) return false;
      const st = fs.statSync(p);
      if (st.mtimeMs > imgTime) return true;
      if (st.isDirectory()) {
        for (const entry of fs.readdirSync(p)) {
          if (entry.startsWith("._") || entry === "node_modules") continue;
          if (hasNewer(path.join(p, entry))) return true;
        }
      }
      return false;
    }
    console.log(roots.some(hasNewer) ? "1" : "0");
  ' "$APP_CREATED_AT")"
  if [[ "$NEEDS_REBUILD" == "1" ]]; then
    echo "Detected code updates since last Docker build — rebuilding images..."
    BUILD_FLAG="--build"
  fi
fi

echo "Starting Docker Compose stack (app port: ${APP_PORT})..."
docker compose up -d ${BUILD_FLAG}

echo "Waiting for ${BASE_URL}/api/health..."
for _ in $(seq 1 45); do
  CODE="$(curl -s -o /dev/null -w "%{http_code}" "${BASE_URL}/api/health" 2>/dev/null || true)"
  if [[ "$CODE" == "200" ]]; then
    echo "Ready! Open: ${BASE_URL}/dashboard"
    exit 0
  fi
  sleep 2
done

echo "Health check timed out. Recent logs:" >&2
docker compose logs --tail=50 app worker >&2 || true
exit 1
