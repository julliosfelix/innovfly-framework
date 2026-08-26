# InnovFly Framework — Schema físico do PostgreSQL (fotografia técnica)

Status: fotografia técnica do estado real do banco, gerada por inspeção
direta do PostgreSQL (`\d+` + `pg_constraint`) e conferida contra a
migration Alembic ([`alembic/versions/0001_ffc01_foundation.py`](../../alembic/versions/0001_ffc01_foundation.py)),
única migration existente até este ponto (FFC-01 + FFC-02 não adicionaram
nenhuma coluna/tabela nova). Não é uma proposta de arquitetura — é o
que existe hoje, para revisão visual no DBeaver.

Gerado em: 2026-08-25, contra a instância de desenvolvimento local
(`innovfly-framework-postgres`, Postgres 16).

## Convenções desta documentação

- "App-only" marca uma regra garantida apenas pelo código Python, sem
  contrapartida no banco.
- Nenhuma tabela usa Row Level Security (RLS). Zero políticas RLS
  configuradas nesta instância.
- Nenhuma tabela tem `updated_at`, `deleted_at` ou `deleted_by`. Só
  `created_at`. Não há soft delete implementado em lugar nenhum ainda —
  consistente com a Capability `audit` estar RESERVED (arquitetura
  v5.4.0, seção 9) e com nenhuma exclusão física ter sido implementada
  (FFC-01/FFC-02 só têm create/list/(para User) deactivate).

---

## 1. `users`

**Finalidade**: identidade global do IAM. Um `User` não carrega papel de
Tenant nem de Product (arquitetura v5.4.0, seção 19).

| Coluna | Tipo | NOT NULL | DEFAULT | UNIQUE | Observação |
|---|---|---|---|---|---|
| `id` | `uuid` | sim | — | — | **PK** |
| `email` | `character varying` | sim | — | sim (`ix_users_email`) | app valida formato via `EmailStr` (Pydantic) — **app-only**, sem CHECK constraint |
| `hashed_password` | `character varying` | sim | — | não | hash bcrypt via passlib; nada no banco garante que é um hash válido — **app-only** |
| `full_name` | `character varying` | sim | — | não | |
| `is_master_admin` | `boolean` | sim | `false` | não | |
| `is_active` | `boolean` | sim | `true` | não | ver seção "Regras app-only" |
| `created_at` | `timestamp with time zone` | sim | — | não | gerado em Python (`default_factory`), não `server_default` |

**PK**: `users_pkey` (`id`).
**Índices**: `ix_users_email` (UNIQUE, btree, `email`).
**FKs recebidas**: `memberships.user_id`, `sessions.user_id`.
**ON DELETE/UPDATE**: n/a (esta tabela não referencia nenhuma outra).

---

## 2. `sessions`

**Finalidade**: sessão de autenticação opaca (token de banco, não JWT —
ver docstring de `iam/models.py`).

| Coluna | Tipo | NOT NULL | DEFAULT | UNIQUE | Observação |
|---|---|---|---|---|---|
| `id` | `uuid` | sim | — | — | **PK** |
| `user_id` | `uuid` | sim | — | não | **FK** → `users.id` |
| `token` | `character varying` | sim | — | sim (`ix_sessions_token`) | 48 bytes URL-safe (`secrets.token_urlsafe(48)`), gerado em Python |
| `created_at` | `timestamp with time zone` | sim | — | não | |
| `expires_at` | `timestamp with time zone` | sim | — | não | 12h após criação, calculado em Python — **sem TTL nativo do Postgres**; nada expira uma Session automaticamente no banco |

**PK**: `sessions_pkey` (`id`).
**Índices**: `ix_sessions_token` (UNIQUE, btree, `token`); `ix_sessions_user_id` (btree, `user_id`).
**FK**: `sessions_user_id_fkey` (`user_id` → `users.id`), `ON UPDATE NO ACTION`, `ON DELETE NO ACTION`.

---

## 3. `tenants`

**Finalidade**: Tenant da plataforma — fronteira de isolamento multi-tenant.

| Coluna | Tipo | NOT NULL | DEFAULT | UNIQUE | Observação |
|---|---|---|---|---|---|
| `id` | `uuid` | sim | — | — | **PK** |
| `name` | `character varying` | sim | — | **não** | sem constraint de unicidade — dois Tenants podem ter o mesmo nome |
| `is_active` | `boolean` | sim | `true` | não | **existe na tabela mas nenhum código da aplicação lê ou grava este campo** (grep confirmou zero ocorrências de `Tenant.is_active` fora da própria definição do model) |
| `created_at` | `timestamp with time zone` | sim | — | não | |

**PK**: `tenants_pkey` (`id`).
**Índices**: nenhum além da PK.
**FKs recebidas**: `memberships.tenant_id`.

---

## 4. `applications`

**Finalidade**: representa um Product dentro da plataforma (ex.: `comprasfly`).

| Coluna | Tipo | NOT NULL | DEFAULT | UNIQUE | Observação |
|---|---|---|---|---|---|
| `id` | `uuid` | sim | — | — | **PK** |
| `slug` | `character varying` | sim | — | sim (`ix_applications_slug`) | |
| `name` | `character varying` | sim | — | não | |
| `created_at` | `timestamp with time zone` | sim | — | não | |

**PK**: `applications_pkey` (`id`).
**Índices**: `ix_applications_slug` (UNIQUE, btree, `slug`).
**FKs recebidas**: `membership_application_access.application_id`.

---

## 5. `memberships`

**Finalidade**: vínculo User × Tenant. Não carrega Application nem papel
de Product (arquitetura v5.4.0, seção 20; decisão registrada em
`tenancy/models.py`).

| Coluna | Tipo | NOT NULL | DEFAULT | UNIQUE | Observação |
|---|---|---|---|---|---|
| `id` | `uuid` | sim | — | — | **PK** |
| `user_id` | `uuid` | sim | — | par único | **FK** → `users.id` |
| `tenant_id` | `uuid` | sim | — | par único | **FK** → `tenants.id` |
| `is_active` | `boolean` | sim | `true` | não | único `is_active` de fato lido pela aplicação (`get_membership_for_user_tenant`) — mas só existe caminho para setar `true` (create); nenhum endpoint desativa Membership |
| `created_at` | `timestamp with time zone` | sim | — | não | |

**PK**: `memberships_pkey` (`id`).
**UNIQUE**: `uq_membership_user_tenant` (`user_id`, `tenant_id`) — impede duas Memberships do mesmo User no mesmo Tenant.
**Índices**: `ix_memberships_user_id` (btree), `ix_memberships_tenant_id` (btree), mais o índice implícito da UNIQUE.
**FKs**: `memberships_user_id_fkey` (`user_id` → `users.id`), `memberships_tenant_id_fkey` (`tenant_id` → `tenants.id`) — ambas `ON UPDATE NO ACTION`, `ON DELETE NO ACTION`.
**FKs recebidas**: `membership_application_access.membership_id`.

---

## 6. `membership_application_access`

**Finalidade**: concede a uma Membership acesso a uma Application
específica. Significa **somente** "este usuário, através desta
Membership, pode acessar esta Application" — não é Product Role nem
Product Permission (regra registrada em
`docs/specifications/platform-admin/FFC-02-provisioning.md`).

| Coluna | Tipo | NOT NULL | DEFAULT | UNIQUE | Observação |
|---|---|---|---|---|---|
| `id` | `uuid` | sim | — | — | **PK** |
| `membership_id` | `uuid` | sim | — | par único | **FK** → `memberships.id` |
| `application_id` | `uuid` | sim | — | par único | **FK** → `applications.id` |
| `created_at` | `timestamp with time zone` | sim | — | não | |

**PK**: `membership_application_access_pkey` (`id`).
**UNIQUE**: `uq_access_membership_app` (`membership_id`, `application_id`).
**Índices**: `ix_membership_application_access_membership_id` (btree), `ix_membership_application_access_application_id` (btree), mais o índice implícito da UNIQUE.
**FKs**: `membership_application_access_membership_id_fkey`, `membership_application_access_application_id_fkey` — ambas `ON UPDATE NO ACTION`, `ON DELETE NO ACTION`.

---

## Tabela de relacionamentos

| Tabela pai | Tabela filha | FK | Cardinalidade | FK participa da PK do filho? |
|---|---|---|---|---|
| `users` | `sessions` | `sessions.user_id` | 1 User → N Sessions | Não |
| `users` | `memberships` | `memberships.user_id` | 1 User → N Memberships | Não |
| `tenants` | `memberships` | `memberships.tenant_id` | 1 Tenant → N Memberships | Não |
| `memberships` | `membership_application_access` | `membership_application_access.membership_id` | 1 Membership → N Application Access | Não |
| `applications` | `membership_application_access` | `membership_application_access.application_id` | 1 Application → N Application Access | Não |

Nenhuma FK participa da Primary Key de nenhuma tabela filha — todas as
seis tabelas usam PK própria (`id` UUID gerado em Python via
`uuid.uuid4()`), nunca PK composta. `memberships` e
`membership_application_access` expressam suas regras de "não duplicar o
par" via UNIQUE constraint separada (`uq_membership_user_tenant`,
`uq_access_membership_app`), não via PK composta.

---

## Divergências reais entre FFC-01/FFC-02 e o schema físico

Registro só o que encontrei de fato — nenhuma correção foi feita.

1. **Campos `datetime` do SQLModel não declaram `timezone=True`
   explicitamente, mas a migration Alembic sim.** Todos os models
   (`iam/models.py`, `tenancy/models.py`) declaram `created_at`/
   `expires_at` como `datetime` puro, sem `sa_column=Column(DateTime(timezone=True))`
   nem qualquer `sa_type`. A migration, por outro lado, cria todas essas
   colunas explicitamente como `sa.DateTime(timezone=True)` — confirmado
   também na inspeção direta do Postgres (`timestamp with time zone` em
   todas). Contra Postgres real isso funciona (a migration manda), mas
   é uma divergência de fato entre o que o Python declara e o que existe
   fisicamente. **Não é hipotético**: foi a causa raiz de um bug real já
   corrigido durante o FFC-01 (`Session.is_valid()` comparando datetime
   naive vs aware quando testado contra SQLite, onde `SQLModel.metadata.create_all()`
   não reproduz o `timezone=True` da migration). O workaround aplicado
   foi no código (`iam/models.py::is_valid()`, normalização para UTC),
   não no alinhamento model↔migration.
2. **`Tenant.is_active` existe na tabela e no model, mas não tem
   nenhum consumidor na aplicação.** Nem leitura, nem escrita, fora do
   próprio `default=True` na criação. Não há endpoint que desative um
   Tenant nem checagem que leve isso em conta em `get_current_user_context`
   ou em qualquer outro fluxo. É código morto do ponto de vista de
   comportamento, presente só como coluna física.
3. **`Membership.is_active` só tem caminho de escrita para `True`.**
   O model e o schema físico suportam `False`, e a leitura
   (`get_membership_for_user_tenant`) já filtra por
   `is_active == True` — mas nenhum endpoint do FFC-01 ou FFC-02
   desativa uma Membership. A capacidade existe na estrutura de dados,
   sem superfície de API que a acione.
4. **Migration única, sem histórico de evolução real.** FFC-01 e FFC-02
   juntos produziram zero migrations novas — todas as tabelas e colunas
   usadas por ambos já existiam desde `0001_ffc01_foundation`. Isso é
   consistente com o que os specs de cada FFC já declaravam ("nenhuma
   migração nova"), só registrando aqui como confirmação física.

## Regras de integridade garantidas só pela aplicação, não pelo banco

1. **Isolamento multi-tenant não usa Row Level Security.** Zero
   políticas RLS no Postgres. Toda a garantia de "Tenant A não acessa
   dado do Tenant B" vem de cláusulas `WHERE` explícitas em
   `get_current_user_context`/`get_membership_for_user_tenant`
   (`capabilities/rbac/dependencies.py`, `capabilities/tenancy/service.py`).
   Uma query direta ao banco, ou um novo endpoint que esqueça o filtro,
   não tem nenhuma rede de segurança no nível do SGBD.
2. **Expiração de Session (12h) é calculada e checada em Python**
   (`Session.is_valid()`), sem TTL nativo do Postgres. Uma linha
   expirada continua fisicamente presente e visível a qualquer query SQL
   direta até ser apagada por `revoke_session()` (chamada só no logout) —
   não há job de limpeza.
3. **`User.is_active` bloqueando login/sessão é 100% lógica de
   aplicação** (`authenticate()`, `get_valid_session()`). O banco não
   tem CHECK nem trigger que impeça, por exemplo, uma
   `INSERT INTO sessions` para um `user_id` cujo `is_active` seja
   `false` — nada a nível de SQL relaciona as duas tabelas dessa forma.
4. **A regra "Master Admin não pode ser inativado" (FFC-02) é
   inteiramente app-only**, vive em `deactivate_user()`
   (`CannotDeactivateMasterAdminError`). O Postgres aceitaria sem
   problema um `UPDATE users SET is_active = false WHERE is_master_admin = true`
   executado diretamente — nada no schema físico expressa essa regra.
5. **Formato de e-mail e força de senha** são validados só no schema
   Pydantic (`UserCreate`), nunca no banco.
6. **A integridade referencial de `membership_application_access` e de
   `memberships` é, na verdade, garantida pelo banco** (FKs `NOT NULL`
   com constraint ativa) — mas a aplicação não trata o erro que o banco
   corretamente levanta: um `membership_id`/`application_id` inexistente
   em `grant_application_access()` não é validado antes do INSERT, e o
   banco rejeita com `IntegrityError`, que hoje sobe como 500 não
   tratado. Registro isso aqui para não ser confundido com os itens
   1-5: aqui o banco **está** protegendo corretamente; o gap é só no
   tratamento do erro pela aplicação (gap já conhecido e documentado
   desde o FFC-01/FFC-02, não corrigido neste levantamento).

## Pontos para revisão futura (não decidido, só observado)

- Ausência de `updated_at` em todas as tabelas — hoje não há como saber
  quando um `is_active` mudou (nem para User, nem para Tenant/Membership
  se algum dia ganhar endpoint de desativação), fora do log de
  aplicação (que também não existe — `audit` é RESERVED).
- Ausência de CHECK constraint de formato em `users.email`.
- `tenants.name` sem UNIQUE — hoje é possível criar dois Tenants com
  nome idêntico (confirmado como physicamente permitido, não testado
  se isso já aconteceu nos dados atuais).
- `sessions` sem mecanismo de limpeza de linhas expiradas — cresce
  indefinidamente enquanto não houver rotina de purge.
- FKs todas `NO ACTION` em `DELETE`/`UPDATE` — coerente com a política
  atual de nunca excluir fisicamente (só inativar), mas relevante
  registrar: se um `DELETE` físico for implementado no futuro para
  qualquer entidade pai (`users`, `tenants`, `applications`,
  `memberships`), ele vai falhar por violação de FK enquanto existirem
  filhos, a menos que a aplicação apague em cascata manualmente ou a
  migration seja alterada para `ON DELETE CASCADE`/`SET NULL` — decisão
  que caberia a quem introduzir exclusão física, não a este
  levantamento.

Nenhum item acima foi corrigido, nenhuma tabela/índice/constraint nova
foi criada, nenhum código de produção foi alterado para produzir este
documento.
