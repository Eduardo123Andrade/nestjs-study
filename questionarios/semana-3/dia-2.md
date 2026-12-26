# Semana 3 · Dia 2 — PostgreSQL via Docker Compose + Prisma conectado

**Data:** 2026-12-26
**Tópicos:** Docker Compose (volume, healthcheck, portas, rede), Prisma 7 (`prisma7.config.ts`, client gerado, driver adapter), `PrismaService`, `OnModuleInit`/`OnModuleDestroy`, `enableShutdownHooks`, `@Global()`

---

## Parte 1 — Decisão: Prisma 7 ou 8?

**Minha pergunta:**
> pq nao usamos a versao mais rescente?

**Resposta:** a 8 funcionaria, mas tem outra API (contratos, `db.orm.public.User`). O plano da semana (`schema.prisma`, migrations, `PrismaClient`, log de queries) segue o modelo da 7. Existe um guia oficial para migrar da 7 para a 8 rota por rota. **Decisão:** Prisma 7.

---

## Parte 2 — Implementação e revisões

**Resultado final:**
- `docker-compose.dev.yml`: Postgres 19 na porta `5450`, volume nomeado e healthcheck com `pg_isready`.
- `prisma7.config.ts`: URL da CLI, com `.env` carregado pelo `dotenv`.
- `prisma/schema.prisma`: client gerado em `src/generated/prisma`, fora do git. O `postinstall` roda o `prisma generate`.
- `src/prisma/`: `PrismaService` (adapter `PrismaPg`, URL vinda do `appConfig`) e `PrismaModule`.
- `main.ts`: `app.enableShutdownHooks()`.

**O que as revisões pegaram:**

| # | Problema | Correção |
|---|---|---|
| 1 | `prisma init` instalou dezenas de arquivos de skills para agentes de IA | removidos. A flag `--no-skills` evita |
| 2 | `output` do client fora do `src` (padrão do init) | `../src/generated/prisma` |
| 3 | `drive: bridge` e `10S`/`5S`: o Compose não validava | `driver` e unidade minúscula |
| 4 | volume em `/var/lib/postgressql/data` (grafia e caminho errados) | `/var/lib/postgresql`. O caminho `/19/docker` funcionava, mas prendia o mount à versão 19 |
| 5 | `.env` apontava para a `5440`, o banco de **outro projeto** | `5450` |
| 6 | script `pre:start` nunca rodaria sozinho | `postinstall` |
| 7 | `PrismaClient` importado de `@prisma/client/extension`: compilava, mas quebrava no boot com "did not initialize yet" | import do client gerado |
| 8 | só `$connect()`: a API subia com o banco inacessível | `SELECT 1` no `onModuleInit` |
| 9 | `$disconnect()` sem `await` (`no-floating-promises`) | `await` |
| 10 | `@Global()` no `PrismaService`, onde não tem efeito | o decorator vai no `PrismaModule` |

---

## Parte 3 — Experimentos

### Persistência do volume

**Pergunta:** com o volume no caminho errado, os dados sobrevivem a um `restart`? E a um `down` + `up`?

**Minha resposta:**
> nao sobreviveriam. iria apagar assim que o container caisse

**Avaliação:** ⚠️ Certo para `down` + `up`, errado para `restart`. O que importa é o container ser **removido**, não parado.

| Situação | Caminho errado | Caminho certo |
|---|---|---|
| `restart`, `stop`/`start`, crash | dados continuam | dados continuam |
| `down` + `up` | banco vazio | dados continuam |
| `down -v` + `up` | banco vazio | banco vazio |

**Comprovado:** com o volume montado, a linha inserida em `teste` voltou depois de `down` + `up`.

### Conexão e encerramento

**Minhas respostas:**
> 1 - sim
> 2 - falha
> 3 - vai continuar falhando
> 4 - nao vai aparecer, pq o control C forca a parada

**Avaliação:**
- **A) Banco no ar: ✅** sobe, depois de corrigir o import.
- **B) Banco inacessível, só `$connect()`: ❌** a API **sobe normalmente**. Com o adapter, a conexão só nasce na primeira query.
- **C) Com `SELECT 1`: ✅** falha no boot com `Can't reach database server`.
- **D) Ctrl+C: ⚠️** não aparece mesmo, mas o motivo é outro. O Ctrl+C manda `SIGINT`, que pode ser capturado. Quem força é o `SIGKILL`. O Nest só escuta os sinais com `enableShutdownHooks()`.

---

## Parte 4 — Perguntas

### 1. Se a API também rodasse no Compose, `localhost:5450` funcionaria na `DATABASE_URL`?

**Minha resposta (primeira):**
> nao. o host continuaria o localhost, mas a porta teria que ser a 5432, a 5450 é para servicos fora da rede que o docker criou

**Avaliação:** ⚠️ Porta certa, host errado.

**Pergunta de apoio:** se a API tenta `localhost:5432`, em qual container ela procura? Que nome do Compose ela deveria usar?

**Minha resposta:**
> no container da api, deveria usar database:5432

**Avaliação:** ✅ O Compose tem um DNS interno que resolve o nome do **serviço** para o container.

### 2. Por que o `$connect()` sozinho não basta para o fail-fast?

**Minha resposta:**
> pois ele nao abre uma conexao real, para isso é preciso uma query

**Avaliação:** ✅

### 3. Por que o encerramento com calma importa num deploy?

**Minha resposta:**
> para que o server termie seus processos internos antes de encerrar

**Avaliação:** ✅

**Complemento:** o orquestrador manda `SIGTERM` e, depois de um prazo, `SIGKILL`. Sem encerramento com calma, o cliente recebe uma conexão cortada sem saber se a escrita aconteceu, e duas escritas fora de uma transação podem ficar pela metade.

### 4. `PrismaModule` com ou sem `@Global()`?

**Minha resposta:**
> com global. é um sistema de estudo nao preciso me preocupar em troca de banco de dados por enquanto

**Avaliação:** ⚠️ Escolha válida, motivo errado. O `@Global()` só muda quem precisa importar o módulo: menos repetição, em troca de uma dependência menos explícita. O que facilita trocar de banco é o repositório (D4).
