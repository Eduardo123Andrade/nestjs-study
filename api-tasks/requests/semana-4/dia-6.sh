#!/usr/bin/env bash
# Semana 4, Dia 6 — isolamento por dono e o que o ADMIN pode fazer
# Uso: bash requests/semana-4/dia-6.sh
# Precisa de: API no ar (pnpm start:dev), o Postgres do docker-compose.dev.yml e jq.
# Cria três usuários (A, B e ADMIN) e apaga os três no fim.
# Sai com código 1 se algum caso falhar.

BASE="${BASE:-http://localhost:3000}"
RUN="$(date +%s)-$$"
PASSWORD='senha-teste-123'
FAILED=0
TOKEN='' STATUS='' BODY=''

sql() { docker exec postgres_dev psql -U postgres -d api_task_dev -qtAc "$1"; }
email() { echo "s4d6-$1-$RUN@example.com"; }

cleanup() {
  sql "DELETE FROM users WHERE id IN (SELECT user_id FROM credentials
       WHERE email IN ('$(email a)', '$(email b)', '$(email admin)'))"
}

# request <método> <rota> [body] — usa $TOKEN, preenche $STATUS e $BODY
request() {
  local args=(-s -w '\n%{http_code}' -X "$1" "$BASE$2")
  [ -n "$TOKEN" ] && args+=(-H "Authorization: Bearer $TOKEN")
  [ -n "${3:-}" ] && args+=(-H 'Content-Type: application/json' -d "$3")
  local out; out="$(curl "${args[@]}")"
  STATUS="${out##*$'\n'}"
  BODY="${out%$'\n'*}"
}

# check <título> <esperado> <obtido>
check() {
  if [ "$2" = "$3" ]; then
    echo "  ✅ $1 → $3"
  else
    echo "  ❌ $1 → esperado $2, veio $3"
    FAILED=$((FAILED + 1))
  fi
}

# expect <título> <status> <método> <rota> [body]
expect() { request "$3" "$4" "${5:-}"; check "$1" "$2" "$STATUS"; }

json() { jq -r "$1" <<<"$BODY"; }

register() {
  TOKEN='' request POST /auth/register \
    "{\"name\":\"$1\",\"email\":\"$(email "$1")\",\"password\":\"$PASSWORD\"}"
  [ "$STATUS" = 201 ] || { echo "Cadastro de $1 falhou ($STATUS): $BODY"; exit 1; }
}

login() {
  TOKEN='' request POST /auth/login \
    "{\"email\":\"$(email "$1")\",\"password\":\"$PASSWORD\"}"
  [ "$STATUS" = 200 ] || { echo "Login de $1 falhou ($STATUS): $BODY"; exit 1; }
  json .data.accessToken
}

# create <título> — cria com o $TOKEN atual e deixa o id em $TASK
create() {
  request POST /tasks "{\"title\":\"$1\"}"
  [ "$STATUS" = 201 ] || { echo "Criar tarefa falhou ($STATUS): $BODY"; exit 1; }
  TASK="$(json .data.id)"
}

# ─────────────────────────────────────────────────────────────
curl -s -o /dev/null "$BASE" || { echo "API fora do ar em $BASE"; exit 1; }
trap cleanup EXIT

register a; A_ID="$(json .data.id)"
register b
register admin
# Promove ANTES do login: o papel vai dentro do token.
sql "UPDATE users SET role = 'admin'
     WHERE id = (SELECT user_id FROM credentials WHERE email = '$(email admin)')"

A="$(login a)"; B="$(login b)"; ADMIN="$(login admin)"
[ -n "$A" ] && [ -n "$B" ] && [ -n "$ADMIN" ] || { echo 'Faltou um token'; exit 1; }

TOKEN="$A"
create 'Tarefa do A'; T1="$TASK"
create 'Outra do A'; T2="$TASK"

# ─────────────────────────────────────────────────────────────
echo; echo '═══ B ataca a tarefa de A'
TOKEN="$B"
expect 'GET /tasks/:id'    404 GET    "/tasks/$T1"
expect 'PUT /tasks/:id'    404 PUT    "/tasks/$T1" '{"title":"hackeada","status":"done"}'
expect 'PATCH /tasks/:id'  404 PATCH  "/tasks/$T1" '{"title":"hackeada"}'
expect 'DELETE /tasks/:id' 404 DELETE "/tasks/$T1"
request GET /tasks;       check 'GET /tasks não traz nada de A' 0 "$(json .meta.total)"
request GET /tasks/stats; check 'GET /tasks/stats não conta as de A' 0 "$(json .data.total)"
expect 'POST /tasks com userId de A' 400 POST /tasks "{\"title\":\"x\",\"userId\":\"$A_ID\"}"
expect 'GET /tasks?userId=A'         400 GET  "/tasks?userId=$A_ID"

echo; echo '═══ A tarefa de A continua intacta'
TOKEN="$A"
request GET "/tasks/$T1"
check 'A lê a própria tarefa' 200 "$STATUS"
check 'título e status não mudaram' 'Tarefa do A/open' "$(json '.data.title + "/" + .data.status')"

# ─────────────────────────────────────────────────────────────
echo; echo '═══ ADMIN: vê e apaga, mas não edita'
TOKEN="$ADMIN"
expect 'GET /tasks/:id de A'   200 GET   "/tasks/$T1"
expect 'PUT /tasks/:id de A'   404 PUT   "/tasks/$T1" '{"title":"moderada","status":"done"}'
expect 'PATCH /tasks/:id de A' 404 PATCH "/tasks/$T1" '{"title":"moderada"}'
request GET /tasks; check 'GET /tasks lista só as dele' 0 "$(json .meta.total)"
expect 'DELETE /tasks/:id de A' 204 DELETE "/tasks/$T1"
expect 'DELETE de id inexistente' 404 DELETE "/tasks/$T1"
expect 'GET de id inexistente'    404 GET    "/tasks/$T1"

# ─────────────────────────────────────────────────────────────
echo; echo '═══ O dono'
TOKEN="$A"
expect 'A não acha mais a tarefa que o ADMIN apagou' 404 GET "/tasks/$T1"
expect 'A edita a própria tarefa' 200 PATCH  "/tasks/$T2" '{"title":"Editada por A"}'
expect 'A apaga a própria tarefa' 204 DELETE "/tasks/$T2"

echo
if [ "$FAILED" -eq 0 ]; then echo 'Tudo certo.'; else echo "$FAILED caso(s) falharam."; exit 1; fi
