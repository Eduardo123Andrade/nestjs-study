# Semana 1 · Dia 3 — `TasksService` e injeção de dependência

**Data:** 2026-12-12
**Tópicos:** provider, `@Injectable()`, injeção pelo construtor, registro em `providers`, escopo singleton, onde lançar exceções

---

## Parte 1 — Decisão de design

### 0. O `NotFoundException` fica no controller ou no service?

**Minha resposta:**
> o "throw error" fica no service. é nele que fica a regra de negocio, ou pelo menos é nele que a regra de negocio acontece atraves de entidades. o controller deve pegar esse erro e tratar para a saida no formato correto, ou deixar subir para um middleware responsavel por essa tratativa.

**Avaliação:** ✅ Boa justificativa, mas o código não segue o próprio argumento.

**Complemento:**
- A ideia está certa: o service **detecta** a regra ("tarefa não existe") e quem fala HTTP **traduz** isso para a resposta.
- Só que o service lança `NotFoundException`, que é uma exceção **HTTP** (404) do `@nestjs/common`. Com isso o service já decide o status code e fica acoplado ao HTTP. Se ele for reutilizado num job, num CLI ou num microservice (gRPC, filas), "404" não faz sentido.
- Na prática, lançar `NotFoundException` no service é **muito comum** em projetos Nest e aceitável num CRUD simples. A versão "pura" do seu argumento seria o service lançar um erro de domínio (`TaskNotFoundError`) e algo na borda HTTP convertê-lo em 404.
- Detalhe de vocabulário: no Nest, quem faz essa tradução centralizada não é um middleware, e sim um **exception filter**. O middleware roda **antes** do handler e não captura exceções lançadas por ele. Isso é a Semana 2, D4.

---

## Parte 2 — Experimentos

### A. Remover `TasksService` de `providers`

**Minha resposta:**
> Erro, "Nest can't resolve dependencies of the TasksController", pois o Nest nao sabe onde esta o TaskService que sera injetado no controller.

**Avaliação:** ✅ Correta.

**Complemento:** a mensagem completa mostra a assinatura do construtor com `?` na posição que falhou, por exemplo `(?)`. Ela também sugere duas causas: o provider não está em `providers` do módulo atual, ou ele vem de outro módulo que precisa estar em `imports` (e exportá-lo). A segunda causa é exatamente o tema do D4.

### B. Remover `@Injectable()` mantendo o registro

**Minha resposta:**
> ao remover o Injectable, o projeto continua funcionando pois o next nao precisa se preocupar em passar dados no construtor do service, visto que o construtor inferido nao recebe parametros.

**Avaliação:** ✅ Correta, e esse era o ponto difícil do experimento.

**Complemento:**
- O que torna uma classe injetável é o **registro em `providers`**, não o decorator.
- O `@Injectable()` serve para o TS emitir `design:paramtypes`, os tipos dos parâmetros do construtor. Sem parâmetros não há o que resolver, então funciona.
- Se o service passar a depender de algo (`constructor(private repo: TasksRepository)`), a falta do decorator quebra a injeção. Por isso a convenção é **sempre** colocar o decorator.
- O controller funciona sem `@Injectable()` porque o `@Controller()` também faz o TS emitir esses metadados.

---

## Parte 3 — Perguntas

### 1. Por que não usar `new TasksService()` no controller?

**Minha resposta:**
> pois é injeto pelo Nest atraves de um singleton, dessa maneira apenas uma instancia da classe existe e o Nest consegue lidar com o ciclo de vida ela

**Avaliação:** ⚠️ Parcial. Você citou um problema (instância única e ciclo de vida), mas a pergunta pedia pelo menos dois.

**Complemento:** os problemas do `new`:
1. **Estado não compartilhado:** se outro controller ou service também fizer `new`, cada um terá **sua própria** lista de tarefas.
2. **Acoplamento:** o controller passa a conhecer a classe concreta e **como construí-la**. Se o service ganhar dependências (repositório, config, logger), o controller teria que criá-las também, e as dependências delas, numa cascata.
3. **Testabilidade:** com DI, no teste você troca o service por um mock (`{ provide: TasksService, useValue: mock }`). Com `new` fixo no código, não dá para substituir. Isso é a Semana 5.
4. **Ciclo de vida:** hooks como `onModuleInit`/`onModuleDestroy` só rodam em instâncias que o Nest gerencia.

### 2. Por que os dados não "zeram" a cada requisição?

**Minha resposta:**
> pois é um singleton e a classe é instanciada ao ligar a aplicacao, dessa maneira tudo fica salvo em memoria e cada requisicao acessa o estado atual da classe

**Avaliação:** ✅ Correta.

**Complemento:**
- É o escopo padrão (`Scope.DEFAULT`). Existem também `Scope.REQUEST` (uma instância por requisição, e aí os dados zerariam) e `Scope.TRANSIENT`. Raramente são necessários.
- Consequência: reiniciar o processo (o `--watch` faz isso a cada save) apaga tudo. O banco resolve isso na Semana 3.

### 3. Qual foi o erro do experimento A?

**Minha resposta:**
> Nest can't resolve dependencies of the TasksController. Significa que a TaskController esta esperando receber uma DI, mas o Nest nao sabe onde encontrar

**Avaliação:** ✅ Correta. O complemento está no experimento A.

### 4. Onde ficou o `NotFoundException` e por quê?

**Minha resposta:**
> Coloquei no service, pois ele é a camada mais proxima do negocio.

**Avaliação:** ✅ Defensável. A ressalva sobre o acoplamento ao HTTP está na Parte 1.

---

## Revisão do código

1. **`app.module.ts`:** `TasksService` está importado mas **fora de `providers`**. O código ficou no estado do experimento A, então a app não sobe.
2. **`getStats` do controller:** chama `this.getTasksByStatus()`, o próprio método do controller, e devolve a lista de tarefas em vez de estatísticas. O `tasksService.getStats()` nunca é usado.
3. **Imports não usados no controller:** `NotFoundException` e `Task`. O oxlint deve apontar os dois.
4. **(Reflexão)** `getStats()` devolve `{ message: 'ok' }` fixo. Que tal calcular a contagem por status?

---

## Resumo do dia

- Provider = classe registrada em `providers`. O Nest instancia e entrega a quem pedir no construtor.
- `@Injectable()` gera metadados dos parâmetros do construtor. É obrigatório na prática quando há dependências, e convenção sempre.
- Escopo padrão é **singleton**: uma instância por app, e o estado vive enquanto o processo vive.
- DI = desacoplamento + estado compartilhado + testabilidade.
- Exceções HTTP no service são comuns, mas acoplam o service ao HTTP. A alternativa é erro de domínio + exception filter.

## Pendências
- [x] Recolocar `TasksService` em `providers` e confirmar que a app sobe
- [x] Corrigir `getStats` no controller para delegar ao service
- [x] Remover imports não usados
- [ ] (Opcional) `getStats` retornar contagem por status
