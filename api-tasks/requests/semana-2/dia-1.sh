#!/usr/bin/env bash
# Semana 2, Dia 1 — middleware de logging
# Uso:
#   bash requests/semana-2/dia-1.sh      → roda tudo
#   bash requests/semana-2/dia-1.sh B    → só o experimento B (A, B, C, D)
# Suba a API antes (pnpm start:dev) e acompanhe o terminal dela: o resultado está no LOG, não aqui.

BASE="${BASE:-http://localhost:3000}"
ONLY="${1:-}"

req() {
  # req <título> <método> <rota> [body]
  local title="$1" method="$2" path="$3" body="${4:-}"
  echo
  echo "── $title"
  echo "   $method $path ${body:+→ $body}"
  if [ -n "$body" ]; then
    curl -s -o /dev/null -w '   [HTTP %{http_code}]\n' -X "$method" "$BASE$path" \
      -H 'Content-Type: application/json' -d "$body"
  else
    curl -s -o /dev/null -w '   [HTTP %{http_code}]\n' -X "$method" "$BASE$path"
  fi
}

run() { [ -z "$ONLY" ] || [ "$ONLY" = "$1" ]; }

# ─────────────────────────────────────────────────────────────
if run A; then
  echo; echo "═══ Experimento A — tempo: depois do next() vs no 'finish'"
  echo "   (deixe um handler lento de propósito antes de rodar)"
  req "rota rápida"          GET /tasks
  req "rota lenta (a sua)"   GET /tasks/stats
fi

# ─────────────────────────────────────────────────────────────
if run B; then
  echo; echo "═══ Experimento B — o middleware vê requisições que falham?"
  req "validação (400)"           POST /tasks '{"title":""}'
  req "not found no service (404)" GET /tasks/999
  req "rota inexistente (404)"    GET /banana
fi

# ─────────────────────────────────────────────────────────────
if run C; then
  echo; echo "═══ Experimento C — escopo: forRoutes('*') vs forRoutes(TasksController)"
  req "tasks"            GET /tasks
  req "reports"          GET /reports/summary
fi

# ─────────────────────────────────────────────────────────────
if run D; then
  echo; echo "═══ Experimento D — url, originalUrl e path"
  req "com query string" GET '/tasks?status=open'
  req "com parâmetro"    GET /tasks/1
fi

echo
