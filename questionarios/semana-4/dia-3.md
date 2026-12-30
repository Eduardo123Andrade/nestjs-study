# Semana 4 · Dia 3 — Estratégia JWT + guard

**Data:** 2026-12-29
**Tópicos:** Passport, `JwtStrategy`, `validate()`, `AuthGuard('jwt')`, `handleRequest`, ordem guard global × de controller, `TokenExpiredError`, `P2003`, tipos `Express.User`, remoção da API key

---

## Parte 1 — Conceitos

### 1. O token só tem o `sub`. De onde sai o `name` do `@CurrentUser()`, e isso muda a resposta sobre o usuário apagado?

**Minha resposta:**
> podemos salvar o nome no token, mas como falei esse nome do @currentUSer nao ta sendo usado para nada, podemos ate tirar e ficar so com  userId.
>
> se nao vamos ter que buscar no banco e isso basicametne fere a excencia so JWT, que seria eu nao ter que fazer consutlas para validar.
>
> o JWT por si so se valida

**Avaliação:** ✅ O `name` saiu, e a strategy não consulta o banco. O preço: um usuário apagado mantém acesso até o token expirar, aceitável com 15 minutos.

**Complemento:** ficou o objeto `{ id }`, e não a string, para o `role` do D5 entrar sem mexer nas rotas.

### 2. O que o `validate()` deve devolver para o `@CurrentUser()` continuar funcionando?

**Minha resposta:**
> devolter o sub (userId)

**Avaliação:** ⚠️ O dado é esse, mas dentro de um objeto: `{ id: payload.sub }`. O retorno vira o `request.user` inteiro.

### 3. A strategy não usa o `JwtService`. De onde ela tira o segredo, e o que acontece se ele for diferente do usado no login?

**Minha resposta:**
> charmaira o nosso servico passando o payload

**Avaliação:** ❌ Ela mesma confere a assinatura, com o segredo recebido na configuração (`secretOrKey`, do `appConfig`). Com um segredo diferente, todo token receberia 401, até os legítimos.

### 4. Com o `ApiKeyGuard` global e o guard JWT no controller, quem roda primeiro se vier só o `Bearer`?

**Minha resposta:**
> ApiKeyGuard

**Avaliação:** ✅ Guard global roda antes do guard do controller. Ele daria 401 por falta da `x-api-key`, e o guard JWT nem rodaria. Por isso o `ApiKeyGuard` saiu.

### 5. Token expirado e token adulterado devem dar respostas diferentes ao cliente?

**Minha resposta:**
> sim, "sua sessao expirou, faca login nvoamente"

**Avaliação:** ✅ A assinatura é conferida antes da validade, então só um token legítimo chega a "expirado". O status é 401 nos dois casos.

### 6. Criar tarefa com o token de um usuário apagado dava 500 (`P2003`). Para qual status deve virar?

**Minha resposta:**
> 401, o usuario precisa fazer login de novo

**Avaliação:** ✅ O body está certo e a rota existe: o que não vale mais é a credencial. Virou a `UserNoLongerExistsException`, sem consulta extra ao banco.

---

## Parte 2 — Fechamento

### 1. Qual é a diferença entre a strategy e o guard? O que mudaria em cada um se o token viesse num cookie?

**Minha resposta:**
> o strategy é a estrategia de autenticacao, internamente ele busca o token e valida
> sem que eu precise implementar uma funcao para isso em um servico proprio
>
> ja o guard serve proteger a rota, ele diz que aquela rota precisa de um
> jwt valido que o strategy vai validar e aprovar, depois disso vai pegar o user
> e devolver pro express

**Avaliação:** ✅ A strategy sabe **como** autenticar, e o guard decide **quando**. Faltou o cookie: só a strategy mudaria (o `jwtFromRequest`). O guard ficaria igual.

### 2. No `handleRequest`, o que aconteceria sem o `if (!user)`? O `@CurrentUser()` salvaria em todas as rotas?

**Minha resposta:**
> poderia passar um user undefined e iria disparar erro 500 em alguns pontos do server

**Avaliação:** ⚠️ O guard deixaria passar mesmo, mas o resultado não seria 500. O Passport entrega `user = false`, e o `@CurrentUser()` responde 401. O perigo é a rota que **não** usa esse decorator: ela responderia normalmente, sem erro nenhum, para quem não tem token.

### 3. O `validate()` confia no `payload.sub` sem conferir nada. Por que isso é seguro?

**Minha resposta:**
> pq internamente o PassportStrategy ja resolve isso, essa funcao validate
> serve para validacoes adicionais relacionado ao meu sistema, como as permissoes de acesso

**Avaliação:** ✅ O `validate` só roda depois de conferidas a assinatura e a validade.

**Complemento:** ele pode levar o `role` para o `request.user`, mas decidir se aquele papel acessa **aquela rota** é trabalho de outro guard (D5).

---

## Testes por HTTP

| Teste | Resultado |
|---|---|
| Token válido: listar, criar, ler | 200 / 201 |
| B lê a tarefa de A | 404 |
| Sem token, `sub` adulterado, outro segredo, `alg: none`, HS512 | 401 |
| Expirado | 401, `Sua sessão expirou, faça login novamente` |
| Expirado e com outro segredo | 401 genérico |
| Usuário apagado lista tarefas | 200, lista vazia |
| Usuário apagado cria tarefa | 401 (antes, 500) |
