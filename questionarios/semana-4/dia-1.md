# Semana 4 · Dia 1 — Cadastro com senha em hash

**Data:** 2026-12-29 (as 5 primeiras perguntas foram respondidas em 28/12)
**Tópicos:** hash × criptografia, salt, custo do bcrypt, pepper com HMAC, limite de 72 bytes, tabela `credentials` 1:1, `CHECK` no banco, escrita aninhada do Prisma, `P2002`

---

## Parte 1 — Conceitos

### 1. Por que guardar um hash da senha, e não a senha criptografada?

**Minha resposta:**
> uma criptografia pode ser desfeita, um hash nunca volta ao valor original

**Avaliação:** ✅ Para o login, basta comparar. Ninguém precisa recuperar a senha original.

### 2. Dois usuários com a mesma senha devem ter o mesmo hash? O que o salt muda nisso?

**Minha resposta:**
> nao, o salt é um "pedaco" a mais na senha do usuario que colocamos para tornar ainda mais dificil adivinhar a senha original

**Avaliação:** ✅ O salt é aleatório e diferente por usuário. Não é segredo: fica dentro do próprio hash.

### 3. Por que o bcrypt é lento de propósito?

**Minha resposta:**
> para que gere um hash mais forte, um atacante teria que ter varios hardwares fortes para tentar quebrar o adivinhar a senha so usuario
> com o hash + salt

**Avaliação:** ⚠️ O hash não fica "mais forte": cada tentativa fica mais cara.

### 4. A tabela `users` já tem 3 linhas. Como adicionar e-mail e senha obrigatórios sem quebrar a migration?

**Minha resposta:**
> pode ser uma tabela autentication, com um user_id como fk, na tabela autenticacao deixamos o email e o hash da senha.
> no login validamos nessa tabela ao invez de buscar na user_id

**Avaliação:** ✅ A tabela nova nasce vazia, então tudo pode ser obrigatório, e o hash não vem junto em toda busca de usuário. Virou o model `Credential`.

### 5. O que a resposta do cadastro não pode trazer, e em qual camada você garante isso?

**Minha resposta:**
> nao pode trazer nenhuma informacao, posso garantir que o repository retorne um true ou false para cadastrado ou nao e mesmo assim no controller
> posso retornar vazio

**Avaliação:** ⚠️ Restritivo demais. O que não pode sair é a senha e o hash. Hoje o service devolve só `id`, `name` e `email`.

### 6. Por que não usar SHA-256, que é rápido e também não tem volta?

**Minha resposta:**
> pq essa velocidade é benefica para um atacante

**Avaliação:** ✅

### 7. Duas requisições cadastram o mesmo e-mail ao mesmo tempo. Um `findUnique` antes do `create` resolve?

**Minha resposta:**
> nao, se chegaram ao mesmo tempo o findUnique nao vai encontrar anda, quem vai garantir isso é o banco com a coluna marcada como findUnique

**Avaliação:** ✅ A coluna é marcada com `@unique` (`findUnique` é o método). A segunda falha com `P2002`, que vira 409.

### 8. O bcrypt só considera os primeiros 72 bytes. Que problema isso causa? `@MaxLength(72)` resolve?

**Minha resposta:**
> parte da senha do usuario pode ser ignorada se ele tentou uma com mais de 72 bytes, e se entar fazer login vai da erro. o MaxLength ver comprimento
> nao bytes

**Avaliação:** ⚠️ Certo sobre bytes. Mas o login **não** dá erro: o corte acontece nos dois lados, então qualquer final depois do byte 72 é aceito.

---

## Parte 2 — Banco

### 1. `Ana@x.com` e `ana@x.com` são a mesma conta? Onde tratar?

**Minha resposta:**
> deveriam ser. temos algumas opcoes,
> 1.1 - por lowercase no codigo e sempre salvar assim (mas isso so garante no codigo)
> 1.2 - criar um trigger na coluna para sempre fazer o lowercase quando salvar (isso garante ate com SQL)
> 1.3 - criar uma collation nao determistica com nivel 2 de forcar para considerar maiuscula e menuscula iguais.
> seguindo esse caminho perdemos a capacidade de um like e tentar buscar por parte de um email. e so seria util
> se ja tivessemos emails cadastrados
>
> com isso acho que da pra fazermos a 1 e a 2 agora e nao termos esse problema no futuro

**Avaliação:** ✅ Ficou a 1.1 no DTO, e um `CHECK (email = lower(email))` no lugar do trigger: ele recusa em vez de corrigir em silêncio. O limite do `LIKE` vale até o Postgres 17.

**Complemento:** o Prisma 7 não representa `CHECK` no schema. Ele entrou por SQL, numa migration criada com `--create-only`.

### 2. Como garantir que `User` e `Credential` sejam criados juntos ou nenhum dos dois?

**Minha resposta:**
> prismaService.credentials.create({
>     data: {
>         ...,
>         user: {
>             ...
>         }
>     }
> })
>
> ou
>
> prismaService.users.create({
>     data: {
>         ...,
>         credentials: {
>             ...
>         }
>     }
> })

**Avaliação:** ✅ A escrita aninhada roda numa transação. Só faltou o `create` dentro da relação. No teste, o e-mail repetido não deixou usuário sobrando.

---

## Parte 3 — Código

### 1. O que acontece com `value.toLowerCase()` no `@Transform` se vier `"email": 123`?

**Minha resposta:**
> vai da erro pq number nao tem toLowerCase

**Avaliação:** ✅ E, como o `@Transform` roda antes da validação, viraria 500 em vez de 400. Daí o `typeof value === 'string'`.

### 2. O hash deve ser calculado antes ou dentro da transação?

**Minha resposta:**
> antes de preferencia na entidade responsavel

**Avaliação:** ⚠️ Antes, sim. Na entidade, não: ela dependeria do bcrypt. Ficou num serviço próprio, e a entidade recebe o hash pronto.

### 3. O que acontece com os usuários se o pepper for perdido ou trocado?

**Minha resposta:**
> vao ser obrigados a criar uma nova senha ao tentar fazer login
> (nao é tao ruim quanto ter a senha vazada)

**Avaliação:** ⚠️ O efeito é esse, mas não é automático: todos veriam "senha inválida", e seria preciso um fluxo de "esqueci a senha".

### 4. Com o pré-hash (HMAC-SHA256 em base64), o limite de 72 bytes no DTO ainda é necessário?

**Minha resposta:**
> se sempre vira 44 bytes nao precisa mais dessa validacao

**Avaliação:** ✅ O limite saiu do DTO.

---

## Parte 4 — Decisões do cadastro

### 1. Por que não aplicar `trim()` nem `toLowerCase()` na senha?

**Minha resposta:**
> pq conta como caractere especial e deixa a senha mais forte

**Avaliação:** ✅ Vale para o espaço e também para as maiúsculas: `toLowerCase()` reduziria as combinações possíveis. Além disso, a senha deve ser exatamente o que a pessoa digitou.

### 2. O 409 revela que aquele e-mail tem conta. Isso é um problema? O que daria para fazer?

**Minha resposta:**
> isso garante que o email ja existe e o usuario pode saber que ele ja ta cadastrado e ir para um fluxo de recuperar senha

**Avaliação:** ⚠️ É a vantagem para o usuário, mas faltou o outro lado: um atacante pode testar uma lista de e-mails e descobrir quem tem conta (enumeração de usuários).

**Complemento:** a alternativa é responder sempre igual e avisar por e-mail, o que exige envio de e-mails. Aqui o 409 fica, e o limite de requisições do D7 dificulta o teste em massa.

---

## Testes por HTTP

| Teste | Resultado |
|---|---|
| Cadastro válido | 201, só `id`, `email` e `name` |
| Mesmo e-mail em maiúsculas | 409 |
| E-mail inválido ou numérico, senha curta, campo extra | 400 |
| 5 cadastros simultâneos | um 201 e quatro 409 |
| Mesma senha em 3 usuários | 3 hashes diferentes |
