# Semana 4 · Dia 6 — Isolamento por dono, agora com ADMIN

**Data:** 2026-12-30
**Tópicos:** papel × posse, IDOR/BOLA, 404 × 403, ordem do spread, `undefined` no `where` do Prisma, métodos explícitos sem filtro, teste manual com três usuários

> O isolamento por dono foi feito na S3D5. Hoje ele foi testado com JWT, e o ADMIN ganhou regras próprias.

---

## Parte 1 — Conceitos

### 1. Por que o `RolesGuard` não consegue decidir "só o dono pode ver esta tarefa"?

**Minha resposta:**
> o RoleGuard define quem pode acessar, quem decide quem pode ver é o filtro, no caso o user ID

**Avaliação:** ⚠️ Ideia certa, faltou o motivo. O guard conhece o papel, a rota e o `:id`, mas não de quem é a tarefa: isso está no banco. Papel se decide no guard; posse, onde o dado é buscado.

### 2. O que acontece com `GET /tasks?userId=<A>`? E se o DTO aceitasse o campo, a ordem do spread protegeria?

**Minha resposta:**
> hoje nao faz nada, nao olhamos a query, apenas o parametro da rota.
>
> o exemplo que voce passou nao salvaria, o user.id é o logado seria o id do adm

**Avaliação:** ❌ A query é lida (`@Query() params: ListTaskDto`), e o `userId`, fora do DTO, dá 400. No spread, o último valor vence: `{ ...params, userId: user.id }` protege, e `{ userId: user.id, ...params }` deixaria B ver as tarefas de A.

**Correção da pergunta:** o "salvaria" estava ambíguo; o sentido era "protegeria".

### 3. Um ADMIN pode ver, editar e apagar a tarefa de outro usuário?

**Minha resposta:**
> apenas ver e apagar, por conformidade de seguranca ele pode ver o que estao salvando no site e apagar caso veja algo ilegal (exemplo hipotetico). editar apenas o owner

**Avaliação:** ✅ Decisão adotada. Moderação justifica ver e apagar, e editar poria palavras na boca do dono.

### 4. Por que é perigoso passar `userId: undefined` ao repositório para o ADMIN ver tudo?

**Minha resposta:**
> pq um atacante pode passar por todos os filtros passar um userId undefined e ver tudo

**Avaliação:** ⚠️ O perigo é real, mas vem de nós: o `userId` sai do token, e o atacante não consegue mandar `undefined`. O risco é um código que esqueça o `userId` e passe a ver tudo, sem erro. Acesso total deve ser um pedido explícito.

### 5. Com a regra do ADMIN, um USER que pede a tarefa de outro recebe 404 ou 403?

**Minha resposta:**
> 404. o user comum nao preicsa saber se a task existe

**Avaliação:** ✅

---

## Parte 2 — Implementação

- **Repositório:** `getAnyTaskById` e `deleteAnyTask`, sem filtro por dono, ao lado dos métodos filtrados. Os métodos privados recebem o `where` pronto.
- **Service:** `getTaskById` e `deleteTask` recebem o `role` e escolhem o método.
- **`updateTask`** não mudou: um ADMIN que tente editar a tarefa de outro recebe 404.

**Erros no caminho:**
- `deleteTask` chamava a si mesmo, no lugar de `_deleteTask`: recursão infinita, e 500 para todo USER que apagasse a própria tarefa. O TypeScript e o lint não acusaram. Só um teste pega.
- O método privado com `userId?` opcional trazia de volta o risco da pergunta 4.

---

## Parte 3 — Fechamento

### 1. Por que a regra do relatório ficou no `RolesGuard`, e a de apagar qualquer tarefa ficou no service?

**Minha resposta:**
> a rota é apenas para adm, se chegou a chamar o service é pq é um adm e pode passar, mas deveria ter um bloqueio no service tbm.
> essa é a camada lida com as regras do sistema

**Avaliação:** ✅ No relatório, basta o papel. Na exclusão, a mesma rota serve aos dois papéis, e a resposta depende também de quem é o dono.

**Complemento:** repetir o bloqueio do relatório no service é defesa em profundidade. Vale quando outro caminho, como uma fila ou outro controller, chama o mesmo service; hoje só há uma rota.

### 2. Uma rota nova chama `getAnyTaskById` por engano. Algum guard impede? O que pegaria o erro?

**Minha resposta:**
> nenhum guard impede regra de negocio, isso deveria ser uma trava no service

**Avaliação:** ⚠️ Nenhum guard impede mesmo. Mas a trava no service depende de alguém lembrar dela, e o engano do exemplo é justamente esquecer. O que pega o erro é um teste: B tenta duplicar a tarefa de A e espera 404. O nome `getAny...` ajuda na revisão.

### 3. Autoavaliação da semana: por que 404, e não 403, na tarefa de outro usuário?

**Minha resposta:**
> 404 pq A nao precisa saber que a tarefa existe e quem alum outro usuario.

**Avaliação:** ✅ O 403 confirmaria que aquele id existe. Com o 404, um id alheio e um inexistente são indistinguíveis.

---

## Testes por HTTP

`api-tasks/requests/semana-4/dia-6.sh`: 20 casos, todos passaram.

| Quem | Resultado |
|---|---|
| B na tarefa de A (`GET`, `PUT`, `PATCH`, `DELETE`) | 404 |
| B em `GET /tasks` e `/tasks/stats` | nada de A |
| `userId` de A no corpo ou na query | 400 |
| ADMIN vê e apaga a tarefa de A | 200 e 204 |
| ADMIN edita a tarefa de A | 404 |
| ADMIN em `GET /tasks` | só as dele |
| Dono edita e apaga a própria tarefa | 200 e 204 |
