# Backlog de evolução da Architecture Baseline v5.4.0

Status: **backlog de sugestões, não decisões aprovadas.**

Este documento não altera a Architecture Baseline v5.4.0. Não é um ADR.
Nenhum item aqui está aprovado, agendado ou decidido — cada um carrega
seu próprio `Status: decisão pendente`. Foi montado a partir do que a
implementação real do FFC-01 e do FFC-02 revelou, mais engenharia
reversa direta do PostgreSQL (via `docs/development/DATABASE-SCHEMA.md`
e inspeção `\d+`/`pg_constraint`), antes de iniciar o ComprasFly.

Fontes lidas para montar este documento: `architecture/innovfly-framework-architecture-v5.4.0.md`,
`DOCUMENTATION-INDEX.md`, `adr/0013-platform-admin-surface.md`,
`specifications/platform-admin/FFC-02-provisioning.md`,
`development/DATABASE-SCHEMA.md`, os models SQLModel (`iam/models.py`,
`tenancy/models.py`), a migration `0001_ffc01_foundation.py`, o código de
IAM/Tenancy/RBAC/Platform Admin (`iam/service.py`, `tenancy/service.py`,
`rbac/context.py`, `rbac/dependencies.py`, `api/internal.py`,
`api/admin/*`), e a árvore atual de `frontend/src/`.

Cada item segue o mesmo formato: **Fato observado**, **Evidência**,
**Problema ou limitação**, **Possível evolução**, **Trade-offs/impactos**,
**Status**.

---

## 1. Frontend do Framework

### AI-01 — `frontend/` não distingue "host de PWA de Product" de "superfície do próprio Framework"

**Fato observado**: a arquitetura v5.4.0 reserva `frontend/` na raiz do
Framework e descreve SvelteKit como stack, mas o que ela detalha sobre
essa área é quase todo voltado a hospedar o frontend dos **Products**,
não a operação do próprio Framework.

**Evidência**:
- Seção 8 (Skeleton): `frontend/` aparece só como posição reservada, sem
  estrutura interna definida (RESERVED, seção 5.1).
- Seção 47: pipeline `FastAPI → OpenAPI → openapi-typescript/Orval →
  TypeScript → SvelteKit`, decisão de ferramenta adiada para "o primeiro
  FFC frontend" — sem dizer de qual frontend (Framework ou Product).
- Seção 48: `App.Locals` carrega `user/tenant/session/application/
  platform permissions` — vocabulário de contexto de plataforma, que
  serve tanto a um Product quanto a um painel administrativo.
- Seção 49 (Tenant Resolution): formas previstas são `tenant1.menufly.com.br`,
  `app.innovfly.com/tenant1`, `cardapio.restaurante.com.br` — todos
  exemplos de resolução de Tenant para um **Product**, nenhum exemplo
  fala de um painel administrativo da plataforma.
- Seção 94: "Todo novo Product inicia como PWA, servido pelo mesmo
  innovfly-framework (SvelteKit)" — a frase central da seção é sobre
  Products, não sobre o Framework operar a si mesmo.
- Em nenhum lugar da v5.4.0 aparece o termo "Control Plane" ou "Platform
  Admin". Essas expressões só existem em comentários de código
  (`api/admin/deps.py`, `api/admin/__init__.py`), que já sinalizam
  textualmente que a v5.4.0 "ainda não define esse conceito".

**Problema ou limitação**: quando um Product real (ComprasFly) precisar
de frontend próprio dentro dessa mesma área `frontend/` reservada pela
seção 8, a fronteira entre "PWA de Product hospedado pelo Framework" e
"app de Platform Admin" dentro do mesmo diretório não está definida por
nenhum documento — nem pela v5.4.0, nem pelo ADR-0013.

**Como o ADR-0013 resolveu para o estado atual**: Platform Admin foi
declarado como superfície do próprio `innovfly-framework` (não é
Product, não é `Application`, sem repositório próprio), vivendo dentro
da mesma `frontend/` já reservada pela seção 8, reaproveitando IAM/
Session/Platform Authorization sem nenhum mecanismo novo. O próprio
ADR-0013 já registra, na seção "Não decidido aqui", que a fronteira
entre `frontend/` como host de PWA de Product vs. área do Platform Admin
fica para revisão futura — este item do backlog só re-registra essa
mesma lacuna já reconhecida, agora com mais contexto histórico.

**Possível evolução**: quando o primeiro FFC de frontend de Product
(ComprasFly) começar, esclarecer explicitamente — via ADR daquele
momento, não aqui — se `frontend/` do Framework comporta múltiplos apps
SvelteKit (um por Product + um de Platform Admin) ou se cada Product
ganha sua própria estrutura fora dessa área.

**Trade-offs/impactos**: decidir cedo demais, sem um segundo consumidor
real de `frontend/`, corre o risco de abstrair antes da hora (seção 42
da arquitetura). Decidir tarde demais corre o risco de o ComprasFly
nascer sem estrutura clara e forçar retrabalho.

**Status**: decisão pendente.

---

## 2. Fronteira Framework × Product

### AI-02 — `CurrentUserContext` nunca foi consumido por um Product real

**Fato observado**: o contrato que o Framework entrega para um Product
resolver sua própria autorização (`CurrentUserContext`: `user_id`,
`tenant_id`, `application_id`, `session_id`, `platform_permissions`)
existe, está implementado e testado — mas nunca foi consumido por
nenhum Product real. `platform_permissions` sempre retorna lista vazia
em todo o código atual; nada a preenche.

**Evidência**: `capabilities/rbac/context.py` (definição do schema),
`capabilities/rbac/dependencies.py::get_current_user_context` (produção
do contexto), `api/internal.py` (endpoint `GET /internal/context`). O
próprio docstring de `api/internal.py` já registra: *"TODO / ADR
REQUIRED se isso virar gargalo real com evidência de um FFC"* — sobre a
escolha de HTTP síncrono em vez de token assinado.

**Problema ou limitação**: o contrato Framework→Product é, hoje,
inteiramente teórico do ponto de vista de um consumidor real. Isso
inclui: (a) a forma de transporte (HTTP síncrono, acoplamento de
disponibilidade — todo Product para de autorizar requisições se o
Framework cair); (b) o formato exato dos campos que um Product vai
precisar além dos 5 já definidos; (c) se `platform_permissions` (hoje
sempre vazio) tem uso real ou é campo morto.

**Possível evolução**: quando o ComprasFly (ou qualquer Product real)
começar a consumir `GET /internal/context` de fato, formalizar o
contrato via ADR — decidir se o transporte HTTP síncrono atual segue
sendo suficiente, se `platform_permissions` precisa ser populado, e
como o contrato deve ser versionado se mudar depois que Products já o
consumirem.

**Trade-offs/impactos**: token assinado (JWT) removeria o acoplamento de
disponibilidade, mas introduz infraestrutura de chaves antes de haver
evidência de que o round-trip HTTP é um gargalo real — a mesma tensão já
registrada na decisão de Session opaca do IAM.

**Status**: decisão pendente.

### AI-03 — Fronteira "Platform Authorization × Product Authorization" declarada, mas nunca exercitada ponta a ponta

**Fato observado**: a regra "Framework decide se o usuário entra na
Application; Product decide o que ele pode fazer dentro dela" está
formalizada na arquitetura (seção 23) e reforçada no FFC-02
("Application Access ≠ Product Role"), mas nenhum Product real ainda
recebeu esse contexto e resolveu uma decisão de autorização de domínio a
partir dele.

**Evidência**: arquitetura v5.4.0 seção 23.1-23.5;
`docs/specifications/platform-admin/FFC-02-provisioning.md`, seção
"Regra: Application Access ≠ Product Role".

**Problema ou limitação**: a fronteira está bem descrita em prosa, mas
sem um consumidor real, não há evidência de que os 5 campos de
`CurrentUserContext` sejam suficientes para um Product resolver Role/
Permission de domínio — isso só será provado quando o ComprasFly tentar
de fato.

**Possível evolução**: usar a primeira integração real do ComprasFly com
`GET /internal/context` como o teste de fogo desta fronteira, e ajustar
o contrato via ADR se faltar algo.

**Trade-offs/impactos**: nenhuma mudança de código é necessária agora —
é um item de observação para quando o ComprasFly começar.

**Status**: decisão pendente.

---

## 3. Banco de dados / modelagem

### AI-04 — Divergência `datetime` entre SQLModel e migration Alembic

**Fato observado**: os models Python (`iam/models.py`, `tenancy/models.py`)
declaram campos `datetime` sem `sa_column`/`sa_type` explícito, enquanto
a migration declara todas as colunas correspondentes como
`sa.DateTime(timezone=True)` — confirmado também na inspeção direta do
Postgres (`timestamp with time zone` em todas as tabelas).

**Evidência**: `docs/development/DATABASE-SCHEMA.md`, seção "Divergências
reais entre FFC-01/FFC-02 e o schema físico", item 1. Não é hipotético:
foi a causa raiz de um bug já corrigido durante o FFC-01
(`Session.is_valid()` comparando datetime naive vs aware sob SQLite, que
não reproduz o `timezone=True` da migration ao rodar
`SQLModel.metadata.create_all()`).

**Problema ou limitação**: contra Postgres real funciona, porque a
migration manda — mas o código Python e a migration descrevem coisas
diferentes. Qualquer novo consumidor que rode `create_all()` (testes,
scripts) reproduz o comportamento naive, não o `timezone=True` real.

**Possível evolução**: alinhar os models para declarar `sa_column=Column(DateTime(timezone=True))`
explicitamente, em vez de depender só da migration para essa garantia.

**Trade-offs/impactos**: mudança pequena e mecânica, mas toca todos os
models com campo de data — vale revisão antes de tocar.

**Status**: decisão pendente.

### AI-05 — `tenants.is_active` sem consumidor

**Fato observado**: a coluna existe no model e na tabela física, mas
nenhum código de aplicação lê ou escreve nela além do `default=True` na
criação.

**Evidência**: `docs/development/DATABASE-SCHEMA.md`, tabela `tenants`;
grep confirmado (zero ocorrências de `Tenant.is_active` fora da própria
definição do model).

**Problema ou limitação**: é uma capacidade de dados que existe sem
superfície de comportamento — nem bloqueia nada, nem é exposta por
nenhum endpoint de desativação.

**Possível evolução**: quando houver necessidade real de desativar um
Tenant (ex.: suspensão de cliente), decidir se o comportamento espelha o
que já existe para User (`is_active` bloqueando acesso) e implementar a
checagem correspondente em `get_current_user_context`.

**Trade-offs/impactos**: nenhum — é campo inerte hoje, sem risco de
regressão em mantê-lo como está.

**Status**: decisão pendente.

### AI-06 — `memberships.is_active` sem operação de desativação

**Fato observado**: a leitura (`get_membership_for_user_tenant`) já
filtra por `is_active == True`, mas nenhum endpoint do FFC-01 ou FFC-02
escreve `False` nesse campo.

**Evidência**: `capabilities/tenancy/service.py::get_membership_for_user_tenant`;
`docs/development/DATABASE-SCHEMA.md`, tabela `memberships`.

**Problema ou limitação**: hoje, revogar o acesso de um User a um Tenant
não é possível pela Platform Admin — só existe inativar o User inteiro
(FFC-02), que é mais amplo (afeta todos os Tenants daquele User).

**Possível evolução**: se surgir necessidade real de revogar só um
vínculo específico (sem inativar o User inteiro), adicionar operação
análoga a `deactivate_user()` para Membership.

**Trade-offs/impactos**: nenhuma mudança de schema necessária — a coluna
já suporta isso, falta só o endpoint/serviço.

**Status**: decisão pendente.

### AI-07 — Ausência de `updated_at` em todas as tabelas

**Fato observado**: todas as 6 tabelas têm `created_at`, nenhuma tem
`updated_at`.

**Evidência**: `docs/development/DATABASE-SCHEMA.md`, seção de
convenções e cada tabela individual.

**Problema ou limitação**: não há como saber, olhando só o banco, quando
um `is_active` mudou (nem para User, nem para Membership/Tenant se algum
dia ganharem operação de desativação) — só o estado final é visível.

**Possível evolução**: adicionar `updated_at` às tabelas cujos campos
mutáveis (`is_active`, principalmente) já são ou passarão a ser
alterados depois da criação.

**Trade-offs/impactos**: mudança de schema pequena, mas atinge todas as
tabelas — melhor decidir de uma vez do que incrementalmente.

**Status**: decisão pendente.

### AI-08 — Ausência de histórico temporal de Membership

Ver seção 5 deste documento (AI-13) — o mesmo fato se aplica aqui do
ponto de vista de modelagem de dados: o schema atual não tem nenhuma
coluna de período de vigência (início/fim de vínculo), só `created_at`.

**Status**: decisão pendente. (detalhado em AI-13)

### AI-09 — Ausência de auditoria

Ver seção 9 deste documento (AI-16).

**Status**: decisão pendente. (detalhado em AI-16)

### AI-10 — Ausência de `deleted_at` / estratégia formal de soft delete

**Fato observado**: nenhuma tabela tem `deleted_at`/`deleted_by`. O
único mecanismo de ciclo de vida hoje é `is_active` (só em `users`,
`tenants` e `memberships` — e só efetivamente usado em `users`, pelo
FFC-02).

**Evidência**: `docs/development/DATABASE-SCHEMA.md`; nenhuma menção a
`deleted_at` em nenhum model ou migration.

**Problema ou limitação**: não há evidência atual, no projeto, de uma
necessidade real de um padrão de "exclusão lógica" (seção 31 da
arquitetura) distinto do que `is_active` já fornece. A arquitetura
reserva o conceito (seções 29-32: inativação, exclusão lógica, exclusão
física como três coisas diferentes), mas nada no FFC-01/FFC-02 até agora
exigiu diferenciar "inativo" de "logicamente excluído".

**Possível evolução**: só introduzir `deleted_at` quando um caso real
exigir distinguir "usuário inativo, mas ainda existe" de "usuário
logicamente removido" — não antecipar.

**Trade-offs/impactos**: antecipar esse campo sem caso de uso real seria
exatamente o tipo de estrutura prematura que a metodologia FFC evita
(seção 1 da arquitetura).

**Status**: decisão pendente — inclusive sobre se há evidência
suficiente para justificar isso agora (avaliação: hoje, não há).

### AI-11 — Constraints `UNIQUE` que merecem revisão

**Fato observado**: `tenants.name` não tem constraint de unicidade —
fisicamente é possível criar dois Tenants com o mesmo nome.

**Evidência**: `docs/development/DATABASE-SCHEMA.md`, tabela `tenants`
("sem constraint de unicidade — dois Tenants podem ter o mesmo nome");
confirmado por inspeção direta (`\d+ tenants` não lista nenhuma UNIQUE
além da PK).

**Problema ou limitação**: se nomes duplicados de Tenant causarem
confusão operacional na Platform Admin (ex.: dois "Shot Gastrobar"), não
há nada no banco impedindo.

**Possível evolução**: avaliar se `name` deveria ser UNIQUE, ou se
duplicidade de nome é aceitável (Tenants são identificados por UUID, não
por nome, em todo o resto do sistema).

**Trade-offs/impactos**: adicionar UNIQUE exigiria decidir o que fazer
com duplicatas já existentes nos dados atuais, se houver.

**Status**: decisão pendente.

### AI-12 — Índices que merecem revisão

**Fato observado**: `applications.name` não tem índice (só `slug` tem);
não existem índices parciais (ex.: `WHERE is_active = true`) em nenhuma
tabela.

**Evidência**: `docs/development/DATABASE-SCHEMA.md`, tabelas
individuais; confirmado via `\d+` em cada tabela.

**Problema ou limitação**: no volume de dados atual (ambiente de
desenvolvimento, poucas dezenas de linhas), isso não tem efeito prático
nenhum. Não há evidência de necessidade real de otimização.

**Possível evolução**: revisar quando houver volume real de dados e
padrões de consulta reais (ex.: busca de Application por nome).

**Trade-offs/impactos**: índice prematuro tem custo de escrita sem
benefício de leitura comprovado — não há motivo para adicionar agora.

**Status**: decisão pendente.

### AI-13 — Política atual de `NO ACTION` nas FKs

**Fato observado**: todas as 5 foreign keys do schema são
`ON UPDATE NO ACTION` / `ON DELETE NO ACTION` (confirmado via
`pg_constraint`, não só pela migration).

**Evidência**: `docs/development/DATABASE-SCHEMA.md`, todas as seções de
FK; query direta a `pg_constraint` durante a auditoria de schema.

**Problema ou limitação**: coerente com a política atual de nunca
excluir fisicamente (só inativar) — mas se um `DELETE` físico for
introduzido no futuro para qualquer entidade pai (`users`, `tenants`,
`applications`, `memberships`), ele vai falhar por violação de FK
enquanto existirem filhos, a menos que a aplicação apague em cascata
manualmente ou a migration seja alterada.

**Possível evolução**: nenhuma ação necessária enquanto a política for
"nunca excluir fisicamente" (arquitetura seção 32: exclusão física só
quando exigida por lei/privacidade, ou quando não compromete
integridade). Se e quando exclusão física for introduzida para alguma
entidade, decidir `CASCADE`/`SET NULL`/manual naquele momento.

**Trade-offs/impactos**: nenhum hoje — é uma decisão que só precisa ser
tomada quando (se) surgir a necessidade real.

**Status**: decisão pendente.

### AI-14 — Estratégia atual de surrogate UUIDs

**Fato observado**: todas as 6 tabelas usam `uuid.uuid4()` gerado em
Python como PK — UUID v4 puro, sem ordenação temporal.

**Evidência**: todos os models (`id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)`).

**Problema ou limitação**: a arquitetura v5.4.0 já registra isto como
decisão estrutural em aberto — seção 53: *"UUIDv7 deve ser avaliado
antes do DDL definitivo, considerando geração, ordenação, índices,
aplicação e PostgreSQL"* — e a seção 16 lista "estratégia de UUID" entre
o que pode bloquear o Framework 1.0.0. Essa avaliação nunca aconteceu; o
DDL definitivo (a migration `0001_ffc01_foundation`) já foi escrito com
UUID v4 puro. UUID v4 tem distribuição aleatória, o que fragmenta
índices B-tree em tabelas grandes (menos localidade que UUIDv7, que
embute timestamp).

**Possível evolução**: decidir explicitamente, via ADR (não aqui — este
documento só registra a lacuna), se a estratégia permanece UUIDv4 ou
migra para UUIDv7, antes que o volume de dados torne essa migração mais
cara.

**Trade-offs/impactos**: no volume atual (desenvolvimento), a diferença
é irrelevante. É uma decisão estrutural que fica mais cara de reverter
depois que existir dado real em produção (arquitetura seção 18: "é caro
desfazer depois que existir dado real?").

**Status**: decisão pendente — e já era uma pendência da própria v5.4.0,
não uma descoberta nova deste levantamento.

### AI-15 — Constraints compostas + surrogate key: padrão já estabelecido

**Fato observado**: `memberships` e `membership_application_access` já
seguem o padrão "PK surrogate (`id` UUID) + UNIQUE composta para regra
de negócio" (`uq_membership_user_tenant`, `uq_access_membership_app`) —
nunca usam a combinação de FKs como PK composta.

**Evidência**: migration `0001_ffc01_foundation.py`; confirmado via
`\d+` (`memberships_pkey` e `uq_membership_user_tenant` são índices
distintos, o segundo não é a PK).

**Problema ou limitação**: nenhum — este item registra que o padrão
atual já é consistente e funciona (testado por
`tests/test_tenant_isolation.py` e `tests/test_user_deactivation.py`),
não uma lacuna.

**Possível evolução**: manter este padrão (surrogate PK + UNIQUE
composta explícita quando a regra de negócio exigir) como referência
para futuras tabelas de relacionamento, em vez de introduzir PK composta.

**Trade-offs/impactos**: nenhum — é a confirmação de uma escolha já
sustentada pelas evidências atuais.

**Status**: não é uma pendência — é um padrão observado que já funciona;
registrado aqui só para referência futura.

---

## 4. Multi-tenancy

### AI-16 — Isolamento multi-tenant é responsabilidade exclusiva da aplicação, sem RLS

**Fato observado**: o PostgreSQL não usa Row Level Security. Zero
políticas RLS configuradas. Todo o isolamento entre Tenants é garantido
por cláusulas `WHERE` explícitas em Python.

**Evidência**: `docs/development/DATABASE-SCHEMA.md`, seção "Regras de
integridade garantidas só pela aplicação"; `capabilities/rbac/dependencies.py::get_current_user_context`;
`capabilities/tenancy/service.py::get_membership_for_user_tenant`
(filtra `Membership.is_active == True` e implicitamente por `tenant_id`
recebido). Testado por `tests/test_tenant_isolation.py`.

**Vantagem potencial do estado atual**: simplicidade — sem overhead de
configuração de política RLS por tabela, lógica de autorização
centralizada e testável em um único ponto (`get_current_user_context`),
já coberta por teste automatizado dedicado ao isolamento.

**Risco potencial**: qualquer novo código (endpoint futuro, query
direta, script de manutenção) que esqueça de aplicar o filtro de Tenant
não tem nenhuma rede de segurança no nível do SGBD — o Postgres, por si
só, permitiria a leitura cross-tenant se a query não filtrar
corretamente.

**Possibilidade de avaliar RLS futuramente**: sim, como uma camada
adicional de defesa (defense in depth), não como substituição da lógica
de aplicação atual. Não há, hoje, evidência de que a abordagem atual
tenha falhado ou seja insuficiente — é uma possibilidade a avaliar, não
uma conclusão.

**Trade-offs/impactos**: RLS adiciona complexidade operacional
(políticas por tabela, `SET ROLE`/`SET search_path` ou equivalente por
conexão, testes adicionais) que não tem, hoje, nenhuma lacuna concreta
justificando o custo.

**Status**: decisão pendente. Este item não conclui que RLS deve ser
implementado.

---

## 5. Histórico

### AI-13 (detalhamento) — Ausência de histórico temporal de Membership

**Fato observado**: `memberships` representa o estado *atual* de um
vínculo User × Tenant, não uma linha do tempo. Tem `created_at` (quando
o vínculo atual começou) mas nenhum campo de fim de vigência, e a
constraint `uq_membership_user_tenant` (`user_id`, `tenant_id`) impede
até fisicamente ter duas linhas para o mesmo par ao longo do tempo sem
apagar ou reaproveitar a linha anterior.

**Evidência**: migration `0001_ffc01_foundation.py`, tabela
`memberships`; `docs/development/DATABASE-SCHEMA.md`.

**Problema ou limitação**: um cenário como
`Alexandre → Empresa A (2023)` seguido de `Alexandre → Empresa X (2024)`
não é representável hoje sem perder a informação de que o vínculo com a
Empresa A existiu — o modelo atual não guarda "quando" um vínculo
terminou, nem preserva vínculos anteriores como histórico consultável.

**Possível evolução**: se houver necessidade real de consultar "todos os
Tenants pelos quais este User já passou, e quando", isso exigiria um
modelo de histórico (ex.: período de vigência na própria linha, ou uma
tabela de eventos separada) — não decidido aqui.

**Trade-offs/impactos**: qualquer solução de histórico é mais cara de
adicionar depois que existirem muitos dados reais sem histórico
retroativo (o histórico só começaria a existir a partir do momento em
que fosse implementado, a menos que dados históricos já tenham sido
perdidos).

**Status**: decisão pendente.

---

## 6. RBAC e Permissions

### AI-17 — Framework resolve `User → Tenant → Application Access`, não `Role → Permission`

**Fato observado**: o que o Framework resolve hoje é estritamente
"este usuário pode acessar esta Application dentro deste Tenant?" — não
modela Role nem Permission de nenhum tipo, nem genéricas nem específicas
de Product.

**Evidência**: `capabilities/rbac/dependencies.py::get_current_user_context`;
arquitetura v5.4.0, seção 22 ("RBAC e Entitlements" — nível de
plataforma) e seção 23 (separação Platform Authorization × Product
Authorization); `docs/specifications/platform-admin/FFC-02-provisioning.md`,
regra "Application Access ≠ Product Role".

**Problema ou limitação**: nenhuma, do ponto de vista do que já foi
decidido — a arquitetura já é explícita que Role/Permission de domínio
(GARÇOM, GERENTE, etc.) são responsabilidade do Product, não do
Framework (seção 23.2). O "problema" é só que essa fronteira nunca foi
exercitada por um Product real (ver AI-03).

**Possível evolução**: quando o ComprasFly precisar resolver suas
próprias Roles/Permissions a partir do `CurrentUserContext` recebido,
usar essa integração real para confirmar (ou revisar) se a fronteira
como está descrita hoje é suficiente.

**Trade-offs/impactos**: nenhuma tabela de Role/Permission deve ser
criada no Framework — isso contradiria a seção 23.2 e duplicaria
responsabilidade que já está corretamente atribuída ao Product.

**Status**: decisão pendente (sobre quando/como formalizar, não sobre
onde a responsabilidade recai — isso já está decidido pela arquitetura).

---

## 7. Auditoria

### AI-18 — Ausência de solução efetiva de auditoria

**Fato observado**: a Capability `audit` está RESERVED — só
`__init__.py` + `README.md`, sem lógica. Ações administrativas do
Platform Admin (criar User, inativar User, criar Tenant/Application/
Membership, conceder Application Access) não deixam nenhum rastro de
quem fez o quê e quando, além do que já existe incidentalmente em
`created_at`.

**Evidência**: `capabilities/audit/README.md` e `__init__.py` (vazios,
RESERVED); arquitetura v5.4.0, seção 9 (registro de maturidade das
Capabilities); nenhuma tabela de log/evento em
`docs/development/DATABASE-SCHEMA.md`.

**Problema ou limitação**: não há como responder, hoje, "quem inativou
o Alexandre e quando" além de olhar o valor atual de `is_active` (sem
sequer um `updated_at` — ver AI-07). Para uma Platform Admin operando
provisionamento real de Products, isso é uma lacuna operacional
relevante, mesmo sem ser uma falha de segurança.

**Possível evolução**: implementar a Capability `audit` quando um FFC
real exigir rastreabilidade de ações administrativas — coerente com a
metodologia (seção 3-7 da arquitetura: Capability RESERVED vira
IMPLEMENTED quando um FFC real a exigir, não antes).

**Trade-offs/impactos**: implementar auditoria requer decidir onde
persistir (tabela própria? Outbox, já reservado na arquitetura, seção
24?), granularidade dos eventos e retenção — não decidido aqui.

**Status**: decisão pendente.

---

## 8. Documentação e DER

### AI-19 — `DATABASE-SCHEMA.md` como fotografia, DER visual como complemento possível

**Fato observado**: `docs/development/DATABASE-SCHEMA.md` documenta o
schema físico atual em texto/tabelas Markdown, obtido por engenharia
reversa direta do Postgres. Não existe, hoje, nenhuma representação
visual (DER) do schema no repositório.

**Evidência**: `docs/development/DATABASE-SCHEMA.md` (criado nesta
mesma sessão de trabalho, antes deste documento).

**Problema ou limitação**: nenhuma — o documento em Markdown já cobre o
que foi pedido (tabelas, colunas, FKs, índices, relacionamentos). Um DER
visual é um complemento possível, não uma lacuna identificada por
evidência de necessidade real ainda.

**Possível evolução**: manter um DER (gerado via export do próprio
DBeaver, ou outra ferramenta) como representação visual complementar ao
Markdown, se for útil na prática para revisão humana. Manter ambos
(texto e visual) coerentes com o schema real conforme ele evolui é
responsabilidade de quem alterar o schema, não um processo automático
que este projeto tenha hoje.

**Distinção que já vale reforçar**: `DATABASE-SCHEMA.md` documenta
**estado atual** (o que existe); este próprio documento
(`ARCHITECTURE-IMPROVEMENTS-v5.4.md`) é **backlog de sugestões**; um ADR
documentaria **decisão tomada**. São três papéis diferentes — a mesma
separação de propósito que já rege `architecture/`, `development/`,
`specifications/` e `adr/` na `DOCUMENTATION-INDEX.md`.

**Trade-offs/impactos**: nenhum processo obrigatório de manutenção de
DER está sendo proposto aqui — a arquitetura atual não define isso, e
este documento não inventa essa obrigação.

**Status**: decisão pendente (se vale manter um DER visual; não é uma
lacuna, é uma possibilidade).

---

## 9. Specifications — correção de modelo documental (não arquitetural)

### AI-20 — `specifications/` passou a existir também no Framework

**Fato observado**: durante o FFC-02, `DOCUMENTATION-INDEX.md` foi
atualizado para explicitar que `specifications/` pode existir tanto no
repositório do Framework quanto nos repositórios de Product, escopado
por quem é dono da feature descrita — antes, a seção "Physical
placement" amarrava `specifications/` exclusivamente a repositórios de
Product.

**Evidência**: `docs/DOCUMENTATION-INDEX.md`, seção "Physical placement"
(texto atual); `docs/specifications/platform-admin/FFC-02-provisioning.md`
é o primeiro uso real dessa categoria dentro do Framework.

**Importante — isto é uma correção do modelo documental, não uma
mudança arquitetural do sistema.** Não altera nenhuma fronteira entre
Framework e Product (seção 11 da arquitetura continua valendo:
"Framework não conhece Products"), não altera a fronteira Public/Private
(seção 93 — `specifications/` do Framework continua proibida de conter
dado real de Product), e não introduz nenhum conceito novo na
Architecture Baseline v5.4.0. Só reconhece, na documentação sobre como
documentar, que uma categoria já pensada para responder "o que uma
feature deve fazer" também se aplica a features que pertencem ao
Framework, não só a Products.

**Status**: já aplicado (não é uma pendência) — registrado aqui só para
manter o histórico de por que essa mudança aconteceu, no mesmo documento
que reúne as demais reflexões pós-FFC-01/FFC-02.

---

## Resumo de decisões pendentes

| Item | Assunto | Status |
|---|---|---|
| AI-01 | Fronteira `frontend/` Framework vs. Product PWA | decisão pendente |
| AI-02 | Contrato `CurrentUserContext` nunca consumido por Product real | decisão pendente |
| AI-03 | Fronteira Platform × Product Authorization não exercitada | decisão pendente |
| AI-04 | Divergência `datetime` SQLModel vs. migration | decisão pendente |
| AI-05 | `tenants.is_active` sem consumidor | decisão pendente |
| AI-06 | `memberships.is_active` sem operação de desativação | decisão pendente |
| AI-07 | Ausência de `updated_at` | decisão pendente |
| AI-08 | Histórico temporal de Membership (ver AI-13) | decisão pendente |
| AI-09 | Auditoria (ver AI-18) | decisão pendente |
| AI-10 | `deleted_at`/soft delete formal | decisão pendente (hoje, sem evidência que justifique) |
| AI-11 | UNIQUE de `tenants.name` | decisão pendente |
| AI-12 | Índices adicionais | decisão pendente |
| AI-13 | `NO ACTION` nas FKs | decisão pendente (sem urgência) |
| AI-14 | Estratégia UUIDv4 vs. UUIDv7 | decisão pendente (já era pendência da v5.4.0, seção 53) |
| AI-15 | Padrão surrogate PK + UNIQUE composta | não é pendência — confirmado como padrão que funciona |
| AI-16 | RLS para multi-tenancy | decisão pendente (não concluído que seja necessário) |
| AI-17 | Formalização RBAC quando Product real integrar | decisão pendente |
| AI-18 | Implementação da Capability `audit` | decisão pendente |
| AI-19 | DER visual complementar | decisão pendente (possibilidade, não lacuna) |
| AI-20 | `specifications/` no Framework | já aplicado — correção documental, não arquitetural |

Nenhum item deste documento foi implementado. Nenhuma migration, ADR,
tabela, endpoint ou permissão foi criada para produzi-lo.
