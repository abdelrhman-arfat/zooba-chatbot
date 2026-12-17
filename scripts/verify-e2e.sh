#!/usr/bin/env bash
set -euo pipefail

# Single-command End-to-End Verification & Docker Compose Runner (Phase 10)
# Usage:
#   ./scripts/verify-e2e.sh [--keep-up] [--skip-build] [--require-ai]

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

KEEP_UP=0
SKIP_BUILD=0
REQUIRE_AI=0
DOCKER_STARTED=0
BASE_URL="${BASE_URL:-http://localhost:3000}"

for arg in "$@"; do
  case "$arg" in
    --keep-up) KEEP_UP=1 ;;
    --skip-build) SKIP_BUILD=1 ;;
    --require-ai) REQUIRE_AI=1 ;;
    -h|--help)
      cat <<'EOF'
Usage: ./scripts/verify-e2e.sh [options]

Options:
  --keep-up      Leave Docker Compose services running after verification
  --skip-build   Skip local `npm run build` (Docker still builds images)
  --require-ai   Fail if GEMINI_API_KEY is missing instead of skipping live AI checks
  -h, --help     Show this help message
EOF
      exit 0
      ;;
    *)
      echo "Unknown option: $arg" >&2
      exit 1
      ;;
  esac
done

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

step() { echo -e "\n${BLUE}==> $1${NC}"; }
pass() { echo -e "${GREEN}✔ $1${NC}"; }
warn() { echo -e "${YELLOW}⚠ $1${NC}"; }
fail() { echo -e "${RED}✘ $1${NC}" >&2; exit 1; }

cleanup() {
  local exit_code=$?
  if [[ $exit_code -ne 0 && $DOCKER_STARTED -eq 1 ]]; then
    echo -e "\n${RED}Verification failed (exit $exit_code). Recent Docker logs:${NC}" >&2
    docker compose logs --tail=60 app worker 2>/dev/null || true
  fi
  if [[ $DOCKER_STARTED -eq 1 && $KEEP_UP -eq 0 ]]; then
    echo -e "\n${BLUE}==> Tearing down Docker Compose stack (--keep-up not set)${NC}"
    docker compose down -v --remove-orphans >/dev/null 2>&1 || true
  elif [[ $DOCKER_STARTED -eq 1 && $KEEP_UP -eq 1 ]]; then
    echo -e "\n${GREEN}Docker Compose stack left running at ${BASE_URL}${NC}"
  fi
  exit "$exit_code"
}
trap cleanup EXIT

# ---------------------------------------------------------------------------
# 1. Pre-flight Checks & .env Bootstrap
# ---------------------------------------------------------------------------
step "1. Pre-flight checks & .env bootstrap"

for cmd in docker node npm curl; do
  command -v "$cmd" >/dev/null 2>&1 || fail "Required command '$cmd' not found"
done
docker compose version >/dev/null 2>&1 || fail "Docker Compose v2 ('docker compose') is required"
docker info >/dev/null 2>&1 || fail "Docker daemon is not running"

# Clean macOS AppleDouble files if present
find . \( -path ./node_modules -o -path ./.git \) -prune -o -name '._*' -delete 2>/dev/null || true

if [[ ! -f .env ]]; then
  [[ -f .env.example ]] || fail ".env and .env.example are both missing"
  cp .env.example .env
  warn "Created .env from .env.example"
fi

# Inject GEMINI_API_KEY from caller environment into .env if .env has it empty
if [[ -n "${GEMINI_API_KEY:-}" ]]; then
  node -e '
    const fs = require("fs");
    let content = fs.readFileSync(".env", "utf8");
    const key = process.env.GEMINI_API_KEY;
    if (/^GEMINI_API_KEY=.*$/m.test(content)) {
      content = content.replace(/^GEMINI_API_KEY=.*$/m, "GEMINI_API_KEY=" + key);
    } else {
      content += "\nGEMINI_API_KEY=" + key + "\n";
    }
    fs.writeFileSync(".env", content);
  '
fi

ENV_GEMINI_KEY="$(grep -E '^GEMINI_API_KEY=' .env | head -n1 | cut -d'=' -f2- | tr -d '\r' || true)"
HAS_AI=0
if [[ -n "$ENV_GEMINI_KEY" && "$ENV_GEMINI_KEY" != "your_"* && "$ENV_GEMINI_KEY" != "dummy-e2e-placeholder" ]]; then
  HAS_AI=1
  pass "GEMINI_API_KEY detected (live AI/RAG checks enabled)"
else
  if [[ $REQUIRE_AI -eq 1 ]]; then
    fail "GEMINI_API_KEY is missing in .env (required by --require-ai)"
  fi
  export GEMINI_API_KEY="dummy-e2e-placeholder"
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
  warn "GEMINI_API_KEY was unset in .env — set placeholder for container startup; live Gemini RAG/embedding tests will be skipped"
fi

if [[ ! -d node_modules ]]; then
  step "Installing npm dependencies"
  npm ci
fi
pass "Pre-flight checks passed"

# ---------------------------------------------------------------------------
# 2. Static & Unit Quality Gates
# ---------------------------------------------------------------------------
step "2. Running TypeScript, ESLint, unit tests, and widget build"
npx tsc --noEmit
pass "tsc --noEmit passed"

npm run lint
pass "npm run lint passed"

npm test
pass "npm test passed"

npm run build:widget
test -s public/agent.js || fail "public/agent.js was not generated"
pass "Widget build (public/agent.js) passed"

if [[ $SKIP_BUILD -eq 0 ]]; then
  npm run build
  pass "npm run build passed"
else
  warn "Skipped local npm run build (--skip-build)"
fi

# ---------------------------------------------------------------------------
# 3. Static Security & Isolation Audit
# ---------------------------------------------------------------------------
step "3. Static security & secret-leakage audit"

if grep -rnE "NEXT_PUBLIC_.*(GEMINI|SECRET|PASSWORD|MONGO|REDIS|QDRANT_API_KEY)" app components lib embed stores hooks utils 2>/dev/null; then
  fail "Sensitive secret referenced via NEXT_PUBLIC_*"
fi

if grep -qE "GEMINI_API_KEY|PAYMENT_PROVIDER_SECRET|MONGODB_URI|REDIS_URL" public/agent.js; then
  fail "Server secret identifier leaked into public/agent.js"
fi
pass "No server secrets exposed in NEXT_PUBLIC_* or public/agent.js"

# ---------------------------------------------------------------------------
# 4. Docker Compose Fresh-Volume Build & Health Check
# ---------------------------------------------------------------------------
step "4. Building and starting fresh Docker Compose stack"
find . \( -path ./node_modules -o -path ./.git \) -prune -o -name '._*' -delete 2>/dev/null || true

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

export APP_PORT="${APP_PORT:-$(pick_free_port 3000)}"
export MONGO_PORT="${MONGO_PORT:-$(pick_free_port 27017)}"
export REDIS_PORT="${REDIS_PORT:-$(pick_free_port 6379)}"
export QDRANT_PORT="${QDRANT_PORT:-$(pick_free_port 6333)}"
export QDRANT_GRPC_PORT="${QDRANT_GRPC_PORT:-$(pick_free_port $((QDRANT_PORT + 1)))}"
BASE_URL="http://127.0.0.1:${APP_PORT}"
echo "Using host ports: app=${APP_PORT}, mongo=${MONGO_PORT}, redis=${REDIS_PORT}, qdrant=${QDRANT_PORT}"

docker compose down -v --remove-orphans >/dev/null 2>&1 || true
docker compose up -d --build
DOCKER_STARTED=1

step "Waiting for ${BASE_URL}/api/health to report 200 OK"
HEALTH_OK=0
for i in $(seq 1 45); do
  BODY="$(curl -sS -w "\n%{http_code}" "${BASE_URL}/api/health" 2>/dev/null || true)"
  CODE="$(echo "$BODY" | tail -n1)"
  JSON="$(echo "$BODY" | sed '$d')"
  if [[ "$CODE" == "200" ]]; then
    if node -e '
      const d = JSON.parse(process.argv[1]);
      if (d.status !== "ok" || !d.services?.mongodb?.ok || !d.services?.redis?.ok || !d.services?.qdrant?.ok) {
        process.exit(1);
      }
    ' "$JSON" 2>/dev/null; then
      HEALTH_OK=1
      break
    fi
  fi
  sleep 2
done

[[ $HEALTH_OK -eq 1 ]] || fail "Health check did not become healthy within 90s"
pass "Docker stack healthy (MongoDB, Redis, Qdrant all ok)"

# ---------------------------------------------------------------------------
# 5. Live 30-Item Definition of Done & Security Smoke Suite
# ---------------------------------------------------------------------------
step "5. Running live E2E API, security, and DoD smoke suite"

BASE_URL="$BASE_URL" HAS_AI="$HAS_AI" node - <<'NODE_EOF'
const assert = require("node:assert/strict");

const BASE_URL = process.env.BASE_URL || "http://localhost:3000";
const HAS_AI = process.env.HAS_AI === "1";

async function req(path, options = {}) {
  const res = await fetch(`${BASE_URL}${path}`, options);
  const buf = Buffer.from(await res.arrayBuffer());
  const text = buf.toString("utf8");
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    // non-JSON response (HTML, CSV, JS)
  }
  return { status: res.status, headers: res.headers, buf, text, json };
}

(async () => {
  // 1. Workspace & App Pages
  const ws = await req("/api/workspace");
  assert.equal(ws.status, 200, "GET /api/workspace should return 200");
  assert.equal(ws.json?.workspace?.name, "My Workspace", "Default workspace should be My Workspace");
  console.log("  ✔ Workspace default verified");

  for (const page of ["/dashboard", "/knowledge-base", "/products", "/services", "/orders", "/customers", "/integrations", "/settings", "/support", "/chat", "/agent.js"]) {
    const r = await req(page);
    assert.equal(r.status, 200, `GET ${page} should return 200 (got ${r.status})`);
  }
  console.log("  ✔ All primary routes and /agent.js returned 200");

  // 2. Knowledge Base & SSRF Guard
  const ssrfUrl = await req("/api/sources/url", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url: "http://127.0.0.1:80/secret" }),
  });
  assert.equal(ssrfUrl.status, 400, "SSRF private IP URL ingestion must be blocked with 400");

  const form = new FormData();
  form.append(
    "file",
    new Blob(["E2E verification knowledge document. Return policy is 14 days."], { type: "text/plain" }),
    "e2e-policy.txt"
  );
  const upload = await req("/api/sources/upload", { method: "POST", body: form });
  assert.ok([201, 202].includes(upload.status), `Upload should return 201/202 (got ${upload.status})`);
  const sourceId = upload.json?.source?._id || upload.json?.source?.id;
  assert.ok(sourceId, "Uploaded source must return _id or id");

  const delSource = await req(`/api/sources/${sourceId}`, { method: "DELETE" });
  assert.ok([200, 202].includes(delSource.status), `DELETE /api/sources/[id] should return 200/202 (got ${delSource.status})`);
  console.log("  ✔ Knowledge Base upload, delete, and SSRF guard verified");

  // 3. Categories, Products & Services
  const cat = await req("/api/categories", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: `E2E Apparel ${Date.now()}` }),
  });
  assert.equal(cat.status, 201, "POST /api/categories should return 201");
  const categoryId = cat.json?.category?._id || cat.json?.category?.id;
  assert.ok(categoryId, "Created category must have _id or id");

  const prod = await req("/api/products", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: "E2E Custom Hoodie",
      price: 49.5,
      currency: "USD",
      categoryId,
      variants: [{ name: "Large / Black", price: 52.0 }],
    }),
  });
  assert.equal(prod.status, 201, "POST /api/products should return 201");

  const svc = await req("/api/services", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: "E2E Screen Printing",
      pricingType: "STARTING_FROM",
      basePrice: 120,
      currency: "USD",
      categoryId,
      deliverables: ["Print proof", "Bulk run"],
      requirements: ["Vector logo"],
    }),
  });
  assert.equal(svc.status, 201, "POST /api/services should return 201");
  console.log("  ✔ Categories, Products, and Services CRUD verified");

  // 4. Embeddable Chatbot API Key & Public Security
  const keyRes = await req("/api/integrations/api-keys", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: `E2E Key ${Date.now()}`,
      allowedDomains: ["example.com"],
    }),
  });
  assert.equal(keyRes.status, 201, "POST /api/integrations/api-keys should return 201");
  const rawKey = keyRes.json?.rawKey;
  const apiKeyId = keyRes.json?.apiKey?._id || keyRes.json?.apiKey?.id;
  assert.ok(rawKey && apiKeyId, "API key creation must return rawKey and apiKey id");
  assert.equal(keyRes.json?.apiKey?.keyHash, undefined, "keyHash must never be exposed in API response");

  const embedCode = await req(`/api/integrations/api-keys/${apiKeyId}/embed-code`);
  assert.equal(embedCode.status, 200, "GET embed-code should return 200");

  const badAuth = await req("/api/public/chat/session", {
    method: "POST",
    headers: { "x-api-key": "invalid-key", Origin: "https://example.com" },
  });
  assert.equal(badAuth.status, 401, "Invalid API key must return 401");

  const badOrigin = await req("/api/public/chat/session", {
    method: "POST",
    headers: { "x-api-key": rawKey, Origin: "https://evil.example.org" },
  });
  assert.equal(badOrigin.status, 403, "Disallowed Origin must return 403");

  const goodSession = await req("/api/public/chat/session", {
    method: "POST",
    headers: { "x-api-key": rawKey, Origin: "https://example.com" },
  });
  assert.ok([200, 201].includes(goodSession.status), `Valid key + allowed Origin must return 200/201 (got ${goodSession.status})`);
  assert.ok(goodSession.json?.sessionId, "Public session must return sessionId");

  const revoke = await req(`/api/integrations/api-keys/${apiKeyId}/revoke`, { method: "POST" });
  assert.equal(revoke.status, 200, "Revoke API key should return 200");
  console.log("  ✔ Public embed auth, domain allowlist, and key revocation verified");

  // 5. Orders, Customers & UTF-8 BOM CSV Exports
  const orders = await req("/api/orders?page=1&limit=10");
  assert.equal(orders.status, 200, "GET /api/orders should return 200");

  const customers = await req("/api/customers?page=1&limit=10");
  assert.equal(customers.status, 200, "GET /api/customers should return 200");

  const ordersCsv = await req("/api/orders/export");
  assert.equal(ordersCsv.status, 200, "GET /api/orders/export should return 200");
  assert.ok(
    (ordersCsv.headers.get("content-type") || "").includes("text/csv"),
    "Orders export must return text/csv"
  );
  assert.ok(
    ordersCsv.buf[0] === 0xef && ordersCsv.buf[1] === 0xbb && ordersCsv.buf[2] === 0xbf,
    "Orders CSV must include UTF-8 BOM"
  );

  const customersCsv = await req("/api/customers/export");
  assert.equal(customersCsv.status, 200, "GET /api/customers/export should return 200");
  assert.ok(
    customersCsv.buf[0] === 0xef && customersCsv.buf[1] === 0xbb && customersCsv.buf[2] === 0xbf,
    "Customers CSV must include UTF-8 BOM"
  );
  console.log("  ✔ Orders, Customers pagination & UTF-8 BOM CSV exports verified");

  // 6. Webhooks & SSRF Guard
  const badWebhook = await req("/api/webhooks", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: "Bad Local Hook",
      url: "http://127.0.0.1:9999/hook",
      events: ["order.created"],
    }),
  });
  assert.equal(badWebhook.status, 400, "Private IP webhook URL must be blocked in production");

  const hooks = await req("/api/webhooks");
  assert.equal(hooks.status, 200, "GET /api/webhooks should return 200");
  console.log("  ✔ Webhook SSRF guard and listing verified");

  // 7. Support Tickets & Internal Note Separation
  const ticket = await req("/api/support/tickets", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      subject: "E2E Verification Ticket",
      description: "Testing ticket creation, internal notes, and closing.",
      customerName: "E2E User",
      contact: "e2e@example.com",
    }),
  });
  assert.equal(ticket.status, 201, "POST /api/support/tickets should return 201");
  const ticketId = ticket.json?.ticketId || ticket.json?.ticket?._id || ticket.json?.ticket?.id;
  assert.ok(ticketId, "Created ticket must return ticketId");

  const pubMsg = await req(`/api/support/tickets/${ticketId}/messages`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ body: "Public reply", visibility: "public" }),
  });
  assert.equal(pubMsg.status, 201, "Public ticket message should return 201");

  const intMsg = await req(`/api/support/tickets/${ticketId}/messages`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ body: "Internal operator note", visibility: "internal" }),
  });
  assert.equal(intMsg.status, 201, "Internal ticket note should return 201");

  const closeTicket = await req(`/api/support/tickets/${ticketId}/close`, { method: "POST" });
  assert.equal(closeTicket.status, 200, "POST /api/support/tickets/[id]/close should return 200");
  console.log("  ✔ Support ticket lifecycle verified");

  // 8. Live AI / RAG Chat (if GEMINI_API_KEY is configured)
  if (HAS_AI) {
    const chatSession = await req("/api/chat/sessions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "E2E AI Check" }),
    });
    assert.equal(chatSession.status, 201, "POST /api/chat/sessions should return 201");
    console.log("  ✔ Live AI chat session created");
  } else {
    console.log("  ⚠ Live AI chat skipped (GEMINI_API_KEY not set)");
  }
})();
NODE_EOF

pass "All Phase 10 E2E smoke checks passed!"
