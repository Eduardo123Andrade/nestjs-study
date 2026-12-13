#!/usr/bin/env bash
# Semana 1, Dia 6 — testes de validação (DTOs + ValidationPipe)
# Uso:
#   bash requests/dia-6.sh          → roda tudo
#   bash requests/dia-6.sh A        → roda só o experimento A (A, B, C, D, F)
# Suba a API antes: pnpm start:dev

BASE="${BASE:-http://localhost:3000}"
ONLY="${1:-}"

req() {
  # req <título> <método> <rota> [body]
  local title="$1" method="$2" path="$3" body="${4:-}"
  echo
  echo "── $title"
  echo "   $method $path ${body:+→ $body}"
  if [ -n "$body" ]; then
    curl -s -w '\n   [HTTP %{http_code}]\n' -X "$method" "$BASE$path" \
      -H 'Content-Type: application/json' -d "$body"
  else
    curl -s -w '\n   [HTTP %{http_code}]\n' -X "$method" "$BASE$path"
  fi
}

run() { [ -z "$ONLY" ] || [ "$ONLY" = "$1" ]; }

# ─────────────────────────────────────────────────────────────
if run A; then
  echo; echo "═══ Experimento A — POST com body inválido"
  req "title vazio"        POST /tasks '{"title":""}'
  req "title numérico"     POST /tasks '{"title":123}'
  req "body vazio"         POST /tasks '{}'
  req "title muito longo"  POST /tasks "{\"title\":\"$(printf 'x%.0s' {1..300})\"}"
  req "válido (controle)"  POST /tasks '{"title":"estudar pipes"}'
fi

# ─────────────────────────────────────────────────────────────
if run B; then
  echo; echo "═══ Experimento B — PATCH: status inválido e mass assignment"
  echo "   (rode 1x só com whitelist, depois 1x com whitelist + forbidNonWhitelisted)"
  req "status inválido"         PATCH /tasks/1 '{"status":"banana"}'
  req "campo extra (hack)"      PATCH /tasks/1 '{"title":"x","hack":true}'
  req "tentando trocar o id"    PATCH /tasks/1 '{"id":"999"}'
  req "conferir a task 1"       GET   /tasks/1
  req "PATCH válido (controle)" PATCH /tasks/1 '{"status":"done"}'
fi

# ─────────────────────────────────────────────────────────────
if run C; then
  echo; echo "═══ Experimento C — PUT exige body completo, PATCH não"
  req "PUT só com title"        PUT   /tasks/2 '{"title":"x"}'
  req "PATCH só com title"      PATCH /tasks/2 '{"title":"x"}'
  req "PUT completo (controle)" PUT   /tasks/2 '{"title":"y","status":"in_progress"}'
fi

# ─────────────────────────────────────────────────────────────
if run D; then
  echo; echo "═══ Experimento D — 'import type' no DTO do POST"
  echo "   (troque o import do CreateTaskDto no controller para 'import type' e rode de novo)"
  req "title numérico" POST /tasks '{"title":123}'
  req "campo extra"    POST /tasks '{"title":"a","hack":true}'
fi

# ─────────────────────────────────────────────────────────────
if run F; then
  echo; echo "═══ Bônus — FilterTasksDto no GET ?status="
  req "status válido"   GET /tasks?status=open
  req "status inválido" GET /tasks?status=banana
  req "sem filtro"      GET /tasks
fi

echo
