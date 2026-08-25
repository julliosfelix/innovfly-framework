# Platform Admin FFC-02 — Provisionamento Mínimo

Status: IMPLEMENTED
Framework: 0.2.0 (a confirmar no registro de versão)
ADR relacionado: [ADR-0013](../../adr/0013-platform-admin-surface.md)

## Objetivo

Permitir que um Master Admin opere pela Platform Admin o mínimo
necessário para provisionar o primeiro Product real: criar as
identidades e vínculos que o ComprasFly vai precisar para existir, sem
nenhuma regra de domínio do ComprasFly.

## Escopo

1. **Users** — criar, listar, inativar (exceto Master Admin — ver "Ciclo
   de vida do User"). Não excluir fisicamente.
2. **Tenants** — criar, listar.
3. **Applications** — criar, listar.
4. **Membership** — vincular User → Tenant.
5. **Application Access** — conceder acesso de Membership → Application,
   e consultar os grants já concedidos a uma Membership.

## Fora de escopo

- Product Role, Product Permission, RBAC de Product (GARÇOM, GERENTE,
  BARTENDER, COZINHEIRO, COMPRADOR, etc.) — pertence ao domínio de cada
  Product, não ao Framework (arquitetura v5.4.0, seção 23.2).
- Auditoria, Insights, Analytics, Realtime, Redis, Billing — Capabilities
  RESERVED, sem consumidor real ainda.
- Control Plane como superfície separada — ver ADR-0013.
- Qualquer funcionalidade de domínio do ComprasFly.
- **Reativação de User — FORA DE ESCOPO.** Só inativação é implementada
  neste FFC. Ver "Ciclo de vida do User" abaixo.
- Exclusão física de qualquer entidade.

## Regra: Application Access ≠ Product Role

Application Access significa somente: *"este usuário, através desta
Membership, pode acessar esta Application."* Não concede papel
operacional nem permissão de domínio dentro da Application — isso é
resolvido pelo próprio Product a partir do `CurrentUserContext` que o
Framework entrega (arquitetura v5.4.0, seção 23.1–23.3). O Framework não
sabe, e não deveria saber, o que um GARÇOM pode fazer no ComprasFly.

## Ciclo de vida do User

Estado atual antes do FFC-02: `User.is_active` já existia e já era
verificado em `authenticate()` — um User inativo não conseguia fazer
*novo* login. O que faltava: uma sessão *já emitida* antes da inativação
continuava válida até expirar (até 12h), porque `get_valid_session()` só
verificava a expiração da Session, nunca `User.is_active`.

Decisão de implementação (documentada aqui e como docstring no código,
sem ADR — não é decisão estrutural, é completar uma Capability já
IMPLEMENTED):

```
User.is_active = false
    ↓
get_valid_session() passa a verificar user.is_active
    ↓
qualquer sessão existente deste usuário deixa de ser aceita na
próxima requisição, sem precisar apagar linhas de Session
```

Ao inativar um User:
- impede novos logins (já valia antes do FFC-02);
- torna inválidas as sessões existentes (novo nesta FFC);
- preserva Membership;
- preserva Application Access;
- não apaga nenhum dado relacionado.

**Master Admin não pode ser inativado pela Platform Admin neste FFC.**
Nem a si próprio, nem por outro Master Admin. Descoberto por revisão de
segurança antes do commit: sem essa regra, e sem reativação implementada,
um Master Admin podia se auto-inativar (ou inativar o único outro Master
Admin restante) e deixar a plataforma sem nenhum operador administrativo
recuperável pela própria UI — só por manipulação direta do banco. É regra
de negócio do ciclo de vida do User dentro deste FFC, não decisão
arquitetural — por isso documentada aqui e como docstring no código, sem
ADR. Master Admin continua podendo inativar Users comuns normalmente.

**Reativação de User permanece fora de escopo.** Se uma dependência real
exigir reativação para o escopo funcionar corretamente, isso deve ser
interrompido e decidido explicitamente antes de implementar — não é uma
extensão trivial do que já existe aqui.

## Critério de validação real

Ao final do FFC devemos conseguir representar, via Platform Admin:

```
Júllios = Master Admin
Alexandre = User
Aldivania = User
Shot Gastrobar = Tenant
ComprasFly = Application

Alexandre → Shot Gastrobar → ComprasFly
Aldivania → Shot Gastrobar → ComprasFly
```

E inativar Alexandre, comprovando que:
- ele não consegue mais autenticar;
- suas relações de Membership/Application Access continuam intactas.

## Decisões de implementação

- `GET /admin/memberships/{id}/applications` foi adicionado para que o
  Master Admin consiga **consultar** os grants de Application Access já
  concedidos a uma Membership, em vez de operar às cegas. Isso
  **complementa**, mas não é o mesmo problema, de uma lacuna de
  robustez já identificada anteriormente em `grant_application_access`
  (ausência de validação de existência de FK antes do INSERT) — essa
  segunda lacuna permanece aberta, não foi corrigida neste FFC.
- Nenhuma migração Alembic nova: todas as colunas usadas (`User.is_active`
  incluído) já existiam desde o FFC-01.
- CSRF: as novas ações mutáveis (criar User/Tenant/Application/
  Membership, conceder Application Access, inativar User) continuam
  implementadas como `<form method="POST">` nativo processado por
  `+page.server.ts`, mesmo padrão do login/logout do FFC-01 — a análise
  do ADR-0013 continua válida sem necessidade de mecanismo de CSRF
  adicional (ver seção "CSRF" do ADR-0013).
- Erros de conflito (ex.: e-mail duplicado ao criar User, slug duplicado
  ao criar Application) não ganharam tratamento dedicado neste FFC —
  continuam retornando erro genérico do backend. Fora de escopo aqui;
  registrado como gap conhecido, não corrigido silenciosamente.
