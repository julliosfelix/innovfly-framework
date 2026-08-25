# ADR-0013: Platform Admin como superfície do innovfly-framework (não Product, não Control Plane)

## Status

Aceito — 2026-08-25

## Contexto

A arquitetura v5.4.0 reserva `frontend/` na raiz do Framework (seção 8,
RESERVED — só posição, sem estrutura interna definida) e descreve SvelteKit
como stack (seção 48), com `App.Locals` carregando contexto de plataforma e
`hooks.server.ts` resolvendo Tenant (seção 49). As seções 47, 48, 49 e 94,
no entanto, descrevem essa camada primariamente como o host dos PWAs dos
**Products** ("todo novo Product inicia como PWA, servido pelo mesmo
innovfly-framework") — não como um painel administrativo da própria
plataforma.

O termo "Control Plane" não aparece em nenhum lugar da arquitetura v5.4.0.
Ele só existe hoje em comentários de código
([`api/admin/deps.py`](../../backend/app/api/admin/deps.py),
[`api/admin/__init__.py`](../../backend/app/api/admin/__init__.py)), que já
sinalizam explicitamente: *"InnovFly Platform Admin — NÃO é declarado como o
Control Plane definitivo (v5.4.0 ainda não define esse conceito)"*. Ou seja,
o próprio código evitou decidir isso prematuramente, e essa lacuna foi
confirmada por uma análise de arquitetura antes deste ADR.

Ao mesmo tempo, já existe backend funcional e validado (IAM, Session,
Platform Authorization, rotas `/admin/*` protegidas por
`require_master_admin`) capaz de sustentar um primeiro FFC de painel
administrativo sem exigir nenhuma peça nova de infraestrutura de
autenticação ou autorização.

## Decisão

1. **Platform Admin é uma superfície do `innovfly-framework`**, não um
   Product. Não representa um negócio consumido por Tenants — é a
   plataforma operando a si mesma. Isso é consistente com a seção 11
   ("Framework não conhece Products") e com a seção 21 (`Application`
   representa um Product) — Platform Admin não é uma `Application`.
2. **Não terá repositório separado neste momento.** Vive dentro de
   `innovfly-framework`, na área `frontend/` já reservada pela seção 8.
3. **Reaproveita IAM, Session e Platform Authorization existentes**
   integralmente. Nenhum mecanismo novo de autenticação, autorização ou
   sessão é introduzido.
4. **Master Admin continua determinado por `is_master_admin`** na tabela
   `users`, exatamente como hoje. Nenhuma tabela de role ou permissão nova
   é criada nesta fase.
5. **"Control Plane" não é declarado como produto ou capability
   independente** nesta decisão. O nome é evitado deliberadamente até
   existir evidência real (uso, múltiplos consumidores, necessidade de
   deploy/versionamento independente) que justifique tratá-lo como tal —
   coerente com a seção 42 ("não abstrair porque parece parecido") e com o
   princípio de reversibilidade da seção 87.

## Trade-offs / Consequências

### Positivas

- Nenhuma infraestrutura nova (sem repositório, sem pipeline de deploy
  separado, sem novo mecanismo de auth) — consistente com "implementar
  somente o necessário" (seção 1).
- Reaproveita 100% do backend já validado nesta sessão (login, sessão
  opaca, `require_master_admin`, isolamento multi-tenant testado).
- Baixo custo de reverter: se um dia o Control Plane precisar virar
  superfície independente, isso é uma extração posterior (seção 45),
  não uma migração de dados ou de contrato de autenticação.

### Negativas / dívida assumida

- O repositório do Framework passa a conter frontend e backend juntos
  antes de existir um segundo consumidor real de `frontend/` (um PWA de
  Product). Se/quando isso acontecer, a fronteira entre "host de PWA de
  Product" e "app de Platform Admin" dentro de `frontend/` **não está
  decidida por este ADR** e pode exigir revisão.
- `is_master_admin` como flag binário não escala para múltiplos perfis de
  administrador. Aceito deliberadamente — não há evidência de necessidade
  real ainda (seção 18: só desenhar com cuidado o que é caro desfazer
  depois de dados reais existirem; hoje não há dado real de múltiplos
  admins).
- Sessão opaca em cookie HttpOnly exige que toda página SSR do painel
  valide a sessão contra o backend a cada request (sem verificação
  offline) — mesma característica já aceita para o IAM como um todo, não
  é uma concessão nova deste ADR.

## Alternativas consideradas e descartadas

- **Repositório próprio para Control Plane** — descartado: nenhuma
  evidência ainda de necessidade de deploy/versionamento independente;
  adicionaria complexidade de fronteira de workspace de IA (seção 68) sem
  justificativa.
- **Modelar Platform Admin como `Application`/Product** — descartado:
  contradiz a seção 11 e a seção 21; Platform Admin não é consumido por um
  Tenant, é a operação da própria plataforma.
- **Novo mecanismo de autenticação (JWT dedicado ao admin, chave
  assinada)** — descartado: nenhuma evidência de que o token opaco atual
  seja insuficiente; introduzir chave assinada agora seria exatamente o
  tipo de infraestrutura prematura que a seção 51 (IAM) já rejeitou para o
  caso geral.
- **Formalizar "Control Plane" como capability independente agora** —
  descartado: seria abstrair antes de haver um segundo consumidor real
  (seção 42–44); o nome fica deliberadamente fora de uso até haver
  evidência.

## CSRF no Platform Admin FFC-01

O frontend autentica com a Session opaca do IAM, transportada em cookie
**HttpOnly** com **`SameSite=Lax`**. `SameSite=Lax` já impede o navegador
de anexar o cookie em requisições POST/PUT/PATCH/DELETE disparadas por
outra origem (o vetor clássico de CSRF via `<form>` auto-submit em site
malicioso), embora ainda o anexe em navegação top-level (GET) — não é
proteção suficiente sozinha, é a primeira camada.

O SvelteKit adiciona uma segunda camada nativa, o `checkOrigin`
(`kit.csrf.checkOrigin`, ligado por padrão): ele compara o header
`Origin` com a origem da própria requisição, mas **só para requisições
POST/PUT/PATCH/DELETE cujo `content-type` seja `application/
x-www-form-urlencoded`, `multipart/form-data` ou `text/plain`** — os três
tipos que um `<form>` HTML nativo consegue enviar cross-site sem
preflight de CORS (`text/plain` está incluído porque é um truque comum
para disfarçar payload JSON como "simples"). Ele **não** cobre
indiscriminadamente qualquer requisição: uma chamada `fetch` com
`content-type: application/json` não passa pelo mesmo mecanismo — nesse
caso a proteção contra origem cruzada viria do CORS do navegador
(preflight), não do `checkOrigin`.

**Decisão**: o FFC-01 não introduz biblioteca ou mecanismo de CSRF
adicional (token dedicado, double-submit cookie, etc.).

**Razão**: a superfície mutável atual é mínima — só `POST /login`
(cria Session) e `POST /logout` (apaga Session), ambas via `<form>`
nativo, portanto já cobertas pelo `checkOrigin`. Nenhuma operação
administrativa (criar/editar/apagar Users, Tenants, Applications, Access)
está exposta pelo frontend neste FFC. O risco foi considerado baixo neste
estágio, não zero.

**Isto não significa que CSRF está resolvido definitivamente para
qualquer frontend futuro do Platform Admin.** É uma decisão válida para a
superfície atual, não um contrato permanente.

**Gatilho para reavaliar**: a introdução de qualquer operação
administrativa mutável real através do frontend — criação, edição,
exclusão ou revogação de Users, Tenants, Applications ou Application
Access. Se, nesse momento, o mecanismo de transporte dessas ações deixar
de ser `<form>` nativo e passar a ser JSON via `fetch` (client-side ou
mesmo server-side com outro content-type), a aplicabilidade do
`checkOrigin` **deixa de valer do mesmo jeito** e precisa ser reavaliada
explicitamente — não presumir que a proteção atual continua cobrindo.

## Não decidido aqui (fica para revisão futura)

- Se/quando Control Plane vira uma capability ou superfície independente.
- Fronteira entre `frontend/` como host de Product PWA vs. área do
  Platform Admin, quando um Product real precisar do mesmo diretório.
- Escolha de ferramenta para pipeline OpenAPI → TypeScript (seção 47 já
  adia essa escolha para o FFC de frontend que a use de fato).
- RBAC de múltiplos administradores.

## Referências

- Architecture Baseline v5.4.0 — seções 8, 11, 18, 21, 42–45, 47–49, 51,
  66, 68, 87, 94.
- [`backend/app/api/admin/deps.py`](../../backend/app/api/admin/deps.py)
- [`backend/app/api/admin/__init__.py`](../../backend/app/api/admin/__init__.py)
