# InnovFly Framework — Arquitetura e Metodologia FLY FAST CORE v5.4.0

> **Architecture Baseline v5.4.0**
>
> Esta versão é uma reescrita do modelo mental da arquitetura InnovFly.
> Não representa apenas uma evolução incremental da v4.x.
>
> **Princípio central:** prever a arquitetura, implementar somente o necessário,
> validar em ambiente real, evoluir através de FFCs e abstrair somente aquilo
> que o código real provar ser comum.

> **v5.0.1:** correção editorial e de precisão da v5.0.0. Não altera o modelo mental, as fronteiras arquiteturais ou os princípios do FLY FAST CORE.
>
> **v5.0.2:** corrige numeração duplicada da seção 19 e a formatação da árvore de diretórios da seção 12, remanescentes da v5.0.1. Não altera o modelo mental, as fronteiras arquiteturais ou os princípios do FLY FAST CORE.
>
> **v5.1.0:** adiciona o Repositório de Product-Template como terceira categoria de repositório, ao lado de Framework e Product. Não altera as fronteiras já estabelecidas entre Framework e Product, nem os princípios do FLY FAST CORE.
>
> **v5.2.0:** adiciona a fronteira Public/Private como política de repositório, ortogonal a Estado de maturidade e SemVer. Não altera as fronteiras já estabelecidas entre Framework, Product-Template e Product.
>
> **v5.3.0:** adiciona a política de Plataforma de Frontend (PWA por padrão, nativo gated por evidência). Não altera as fronteiras já estabelecidas.

> **v5.4.0:** formaliza a autorização em duas camadas: Platform Authorization, responsabilidade do Framework/InnovFly, e Product Authorization, responsabilidade de cada Product. Define o `CurrentUserContext` como fronteira conceitual entre as camadas, sem congelar sua implementação.

---

# 1. Por que a v5 existe

As versões anteriores consolidaram uma arquitetura ampla para uma plataforma SaaS:

- IAM;
- Tenancy;
- RBAC;
- Applications;
- Audit;
- Analytics;
- Billing;
- Storage;
- Workers;
- Outbox;
- Redis;
- PostgreSQL;
- SvelteKit;
- observabilidade;
- lifecycle de dados;
- LGPD;
- segurança.

A v5 introduz a distinção fundamental:

> **O Skeleton arquitetural pode ser amplo. A implementação inicial deve ser estreita.**

O Framework fornece previsibilidade para novos Products sem exigir que todas as capacidades previstas sejam implementadas antes do primeiro Product.

O primeiro Product nasce através do **FLY FAST CORE (FFC)**.

---

# 2. FLY FAST CORE

## 2.1 Definição

> **FLY FAST CORE é a menor versão funcional e validável de um sistema real, capaz de executar seu propósito em ambiente real, utilizando dados rastreáveis e produzindo código que permanece na evolução do Product.**

FFC não é protótipo descartável nem código destinado obrigatoriamente a ser reescrito.

É a primeira implementação operacional do sistema.

---

# 3. O FFC e o Framework

O Framework também evolui através de FFCs.

A mesma metodologia é aplicada recursivamente:

```text
Framework Skeleton
       ↓
Framework FFC
       ↓
Product FFC
       ↓
necessidade real
       ↓
implementação
       ↓
validação
       ↓
nova versão
```

O Framework não precisa estar 100% implementado para que o primeiro Product exista.

---

# 4. Skeleton ≠ Framework implementado

O Skeleton é um **mapa arquitetural previsível**.

Pode reservar:

```text
IAM
Tenancy
RBAC
Audit
Analytics
Insights
Billing
Feature Flags
Notifications
Observability
Realtime
Storage
Workers
```

A existência física de um diretório não significa que sua capacidade esteja implementada.

> **O Skeleton antecipa a estrutura; o FFC implementa somente o necessário para o estágio atual do sistema.**

---

# 5. Profundidade do Skeleton

Existem níveis diferentes de compromisso arquitetural.

## 5.1 RESERVED

Somente:

- nome;
- posição;
- relação prevista no grafo de dependência.

Exemplo:

```text
capabilities/
└── insights/
    └── __init__.py
```

RESERVED não significa:

```text
models/
schemas/
services/
rules/
routes/
```

nem:

```python
class InsightsService:
    ...
```

> **RESERVED significa nome e posição no grafo de dependência, nunca estrutura interna, modelo de dados ou contrato público.**

---

## 5.2 IMPLEMENTED

A capacidade foi implementada porque um FFC real exigiu sua utilização.

Possui código, testes adequados ao estágio, integração real e documentação suficiente.

---

## 5.3 VALIDATED

A capacidade implementada foi exercitada por um consumidor real e demonstrou funcionar no contexto para o qual foi criada.

---

## 5.4 STABLE

A capacidade sobreviveu a uso real suficiente para que seus contratos e invariantes sejam considerados confiáveis.

---

# 6. Estados de maturidade

Cada Capability possui ciclo próprio:

```text
RESERVED
    ↓
IMPLEMENTED
    ↓
VALIDATED
    ↓
STABLE
```

Nem toda Capability precisa chegar a STABLE.

Uma Capability pode permanecer RESERVED por anos sem bloquear o Framework.

---

# 7. Registro vivo de capacidades

O Framework deve manter um registro:

| Capability | Estado | FFC gatilho | Framework |
|---|---|---|---|
| IAM | VALIDATED | FFC-01 | 0.1.0 |
| Tenancy | VALIDATED | FFC-01 | 0.1.0 |
| RBAC | IMPLEMENTED | FFC-01 | 0.1.0 |
| Storage | IMPLEMENTED | FFC-01 | 0.1.0 |
| Outbox | IMPLEMENTED | FFC-01 | 0.1.0 |
| Analytics | RESERVED | — | — |
| Insights | RESERVED | — | — |
| Billing | RESERVED | — | — |
| Realtime | RESERVED | — | — |

O registro explica por que cada capacidade existe e qual FFC provocou sua implementação.

---

# 8. Framework Skeleton

```text
innovfly-framework/
│
├── backend/
│   └── app/
│       ├── core/
│       ├── capabilities/
│       ├── shared/
│       ├── integrations/
│       ├── workers/
│       ├── api/
│       └── main.py
│
├── frontend/
├── infrastructure/
├── scripts/
├── docs/
├── .github/
├── docker-compose.yml
├── .env.example
├── .gitignore
├── README.md
└── LICENSE
```

O Framework não utiliza `modules/` para Products.

---

# 9. Capabilities do Framework

`capabilities/` representa capacidades transversais da plataforma.

```text
capabilities/
├── iam/
├── tenancy/
├── rbac/
├── audit/
├── analytics/
├── insights/
├── billing/
├── feature_flags/
├── notifications/
└── observability/
```

Capacidades ainda não utilizadas permanecem RESERVED.

---

# 10. Products

Cada Product possui seu próprio repositório.

Exemplo:

```text
innovfly-menufly/
```

```text
backend/
└── app/
    ├── core/
    ├── modules/
    │   ├── menus/
    │   ├── products/
    │   ├── orders/
    │   ├── kitchen/
    │   └── customers/
    └── ...
```

> **`capabilities/` pertence ao Framework. `modules/` pertence ao Product.**

---

# 11. Framework não conhece Products

O Framework não conhece:

```text
MenuFly
AgendaFly
ReservaFly
GuardianFly
```

Products podem utilizar capacidades do Framework.

Um Product não deve depender diretamente de outro Product.

---

# 12. Repository Boundaries e agentes de IA

Cada Product possui workspace/repositório próprio.

```text
D:\Dev\InnovFly
├── framework
│   └── innovfly-framework
└── products
    ├── menufly
    ├── agendafly
    └── ...
```

Um agente trabalhando no MenuFly deve receber somente o workspace do MenuFly.

Isso reduz alterações acidentais, vazamento de contexto e modificações indevidas no Framework ou em outros Products.

---

# 13. Evolução do Framework por FFC

```text
Framework Skeleton
        ↓
Framework FFC
        ↓
Product FFC
        ↓
necessidade descoberta
        ↓
Capability implementada
        ↓
testes
        ↓
validação
        ↓
Framework version
```

Exemplo:

```text
Framework 0.1.0
      ↓
MenuFly FFC-01
      ↓
Storage necessário
      ↓
Storage implementado
      ↓
Framework 0.2.0
```

---

# 14. O Framework não precisa estar completo

É válido existir:

```text
RESERVED
RESERVED
IMPLEMENTED
IMPLEMENTED
RESERVED
```

simultaneamente.

Isso representa maturidade diferente entre capacidades.

---

# 15. SemVer e maturidade

Enquanto o Framework estiver sendo moldado por Products reais:

```text
0.x.y
```

Mudanças de contrato podem ocorrer.

Exemplo:

```text
0.1.0
0.2.0
0.2.1
0.3.0
```

`1.0.0` não significa que todas as capacidades previstas estejam STABLE.

Significa que as **decisões estruturais fundamentais** atingiram estabilidade suficiente.

---

# 16. O que pode bloquear o Framework 1.0.0

Exemplos:

- User global;
- Tenant;
- Membership;
- Application;
- isolamento multi-tenant;
- modelo básico de autorização;
- estratégia de UUID;
- estrutura fundamental de persistência;
- invariantes de segurança.

Essas decisões devem ser pensadas antes de dados reais existirem.

---

# 17. O que não precisa bloquear 1.0.0

Capabilities adiáveis não precisam estar STABLE:

```text
Insights
Realtime
Analytics avançado
Feature Flags sofisticados
Observability avançada
Recommendation
BI
```

Cada uma possui ciclo de maturidade próprio.

---

# 18. Decisões estruturais vs capacidades evolutivas

Pergunta principal:

> **É caro desfazer depois que existir dado real?**

Se SIM:

```text
desenhar cuidadosamente antes
```

Se NÃO:

```text
permitir evolução através do FFC
```

---

# Mapa de leitura da arquitetura

A partir daqui, o documento entra na referência técnica.

Os conceitos metodológicos já definidos nas seções 1–18 são aplicados nas camadas seguintes:

```text
Modelo mental / FFC
        ↓
Framework / Capabilities
        ↓
IAM / Tenancy / RBAC
        ↓
Infraestrutura / Dados / Frontend
        ↓
Products / Domain Modules
        ↓
Maturidade / Versionamento / Evolução
```

As seções 19–66 descrevem principalmente as capacidades e decisões técnicas do Framework. As seções 67 em diante retomam governança, Products, abstração, maturidade e evolução.

# 19. IAM

O User é global.

```text
users
├── id UUID
├── email
├── email_normalized
├── name
├── password_hash
├── status
├── email_verified_at
├── last_login_at
├── created_at
└── updated_at
```

---

# 20. Tenancy

```text
User
  │
  ▼
Membership
  │
  ▼
Tenant
```

A associação User × Tenant é representada por Membership.

---

# 21. Application

`Application` representa um Product dentro da plataforma.

```text
MenuFly
AgendaFly
ReservaFly
```

Não confundir:

```text
Application
≠ Repository
≠ Tenant
```

---

# 22. RBAC e Entitlements

No nível da plataforma:

```text
Permission
→ a identidade/contexto pode executar a ação de plataforma?

Entitlement
→ o plano contratado permite a capacidade?
```

O RBAC da plataforma não substitui a autorização do domínio.

A autorização do Product é tratada separadamente conforme a seção 23.

---

# 23. Autorização em duas camadas

A arquitetura distingue dois níveis de autorização que respondem a perguntas diferentes.

## 23.1 Platform Authorization

É a autorização transversal da plataforma, fornecida pelo Framework/InnovFly.

Responsabilidades:

```text
Identity
Authentication
Session
Tenant Context
Membership
Application Access
Platform Roles / Permissions
Entitlements
```

Pergunta principal:

> **Este usuário pode acessar esta Application dentro deste Tenant?**

Fluxo conceitual:

```text
User
  ↓
IAM
  ↓
Tenant Membership
  ↓
Application
  ↓
Platform Authorization
  ↓
acesso permitido ao Product
```

O Framework não deve conhecer papéis operacionais específicos de um Product, como `GARÇOM`, `BARTENDER`, `COZINHEIRO` ou `COMPRADOR`.

## 23.2 Product Authorization

Depois que o acesso à Application foi autorizado, o Product determina o que o usuário pode fazer dentro do seu próprio domínio.

Responsabilidades:

```text
Product Roles
Product Permissions
Domain Policies
Business Authorization Rules
```

Pergunta principal:

> **Dentro desta Application, o que este usuário pode fazer?**

Exemplo no ComprasFly:

```text
GERENTE
COMPRADOR
GARÇOM
BARTENDER
COZINHEIRO
COLABORADOR
```

Esses papéis pertencem ao domínio do Product e não ao RBAC global da plataforma.

## 23.3 Fronteira entre Framework e Product

O Framework entrega ao Product o contexto de identidade e autorização da plataforma.

Conceitualmente:

```text
CurrentUserContext
├── user_id
├── tenant_id
├── application_id
├── session_id
└── platform_permissions
```

O Product utiliza esse contexto para resolver suas próprias regras de autorização.

```text
Framework
    │
    │ usuário autenticado e autorizado
    ▼
CurrentUserContext
    │
    ▼
Product Authorization
    │
    ▼
Domain Policy
```

`CurrentUserContext` é uma fronteira conceitual da arquitetura. Sua forma definitiva, campos adicionais e implementação devem ser validados durante um FFC antes de se tornarem contrato público estável.

## 23.4 Exemplo de contexto

O mesmo User pode possuir diferentes papéis de Product em diferentes contextos:

```text
User
│
├── Tenant: Shot Gastrobar
│      │
│      └── Application: ComprasFly
│             └── Product Role: GERENTE
│
└── Tenant: Outro negócio
       │
       └── Application: ComprasFly
              └── Product Role: COLABORADOR
```

A identidade permanece global. O contexto de autorização muda conforme Tenant, Application e regras do Product.

## 23.5 Regra arquitetural

> **O Framework decide se o usuário pode entrar no contexto da Application. O Product decide o que o usuário pode fazer dentro desse contexto.**

Essa separação impede que papéis específicos de domínio contaminem o IAM global da plataforma.

---

# 24. Transactional Outbox

Operações críticas registram eventos na mesma transação PostgreSQL.

```text
BEGIN
 ↓
Business Change
 ↓
INSERT outbox_event
 ↓
COMMIT
 ↓
Dispatcher
 ↓
Redis / Worker
```

---

# 25. Workers

Podem processar:

- e-mails;
- notificações;
- analytics;
- billing;
- webhooks;
- storage;
- manutenção;
- retention;
- garbage collection.

Implementar somente quando houver necessidade real.

---

# 26. Redis

Pode fornecer:

- filas;
- cache;
- locks;
- rate limiting;
- tenant resolution;
- Pub/Sub.

Não é fonte definitiva de dados de negócio.

---

# 27. Storage

Abstração:

```text
StorageService
```

Providers previstos:

```text
MinIO
S3
GCS
```

Providers não necessários podem permanecer RESERVED.

---

# 28. File Assets

PostgreSQL guarda metadados:

```text
file_assets
├── id UUID
├── tenant_id UUID
├── application_id UUID
├── storage_provider
├── bucket
├── object_key
├── original_filename
├── content_type
├── size_bytes
├── checksum
├── status
├── created_by
└── created_at
```

---

# 29. Ciclo de vida dos dados

Três conceitos:

```text
INATIVAÇÃO
EXCLUSÃO LÓGICA
EXCLUSÃO FÍSICA
```

Não são sinônimos.

---

# 30. Inativação

Estados operacionais:

```text
ACTIVE
INACTIVE
SUSPENDED
BANNED
```

Motivos podem incluir banimento, strikes, inadimplência, suspensão ou desativação.

---

# 31. Exclusão lógica

Pode utilizar:

```text
deleted_at
deleted_by
```

O registro continua armazenado e pode ser restaurado quando permitido.

---

# 32. Exclusão física

Purge definitivo somente quando:

1. exigido por lei;
2. exigido por política de privacidade;
3. permitido porque não compromete referências, integridade ou histórico.

A decisão é específica por tipo de informação.

---

# 33. Legal Hold

```text
Candidate
 ↓
Legal Hold?
 ├── YES → KEEP
 └── NO  → continuar avaliação
```

---

# 34. Garbage Collector

Avalia:

```text
Retention Policy
Legal Hold
References
Dependencies
Anonymization
Purge
```

Também pode tratar objetos órfãos no Storage.

---

# 35. LGPD / Privacy

A saída de um Tenant normalmente remove:

```text
tenant_membership
```

e não necessariamente:

```text
users
```

quando o User continua necessário em outros contextos.

---

# 36. Analytics

O Skeleton pode reservar:

```text
capabilities/
└── analytics/
```

sem implementar Analytics antes da necessidade.

Quando necessário:

```text
Product event
 ↓
analytics_events
 ↓
aggregation
```

---

# 37. Insights

Pode existir inicialmente somente:

```text
capabilities/
└── insights/
    └── __init__.py
```

Não assumir antecipadamente:

```text
models/
schemas/
rules/
services/
routes/
```

nem um engine de regras.

O primeiro FFC que exigir Insights determinará sua forma.

---

# 38. Realtime

Podem ser previstos:

```text
SSE
WebSocket
Redis Pub/Sub
```

A implementação ocorre somente quando um FFC exigir tempo real.

---

# 39. Observability

O Skeleton prevê:

```text
logging
metrics
tracing
health
error tracking
```

Mínimo inicial:

```text
structured logging
request_id
error handling
health endpoint
```

OpenTelemetry, Prometheus e Grafana podem ser adicionados posteriormente.

---

# 40. Feature Flags

Pode existir:

```text
capabilities/
└── feature_flags/
```

Implementação sofisticada somente quando houver necessidade real de rollout, beta, tenant targeting ou experimentos.

---

# 41. Domain Modules

Domain Modules são lógica de negócio.

Exemplo:

```text
Product
└── modules/
    └── reservations/
```

Não são Capabilities do Framework.

---

# 42. Regra contra abstração prematura

> **Não extrair um Domain Module compartilhado apenas porque duas verticais possuem funcionalidades com o mesmo nome ou propósito superficialmente semelhante.**

Exemplo:

```text
GASTRO → reserva de mesa
BELEZA → reserva de horário/profissional
```

O nome não prova que existe o mesmo domínio.

---

# 43. Duplicação antes da abstração

Dois Products podem implementar soluções próprias:

```text
MenuFly
└── modules/
    └── reservations/
```

```text
Beauty Product
└── modules/
    └── appointments/
```

> **Duplicação de domínio é preferível a uma abstração errada.**

---

# 44. Quando considerar extração

Somente depois de implementações reais em múltiplos Products:

```text
Implementação A
        +
Implementação B
        ↓
Comparação de comportamento
        ↓
Identificação de invariantes comuns
        ↓
Núcleo genuinamente comum
        ↓
Avaliação de extração
```

---

# 45. Extração de Domain Module

A localização futura de um Domain Module extraído permanece deliberadamente aberta.

Pode envolver:

- pacote;
- biblioteca;
- repositório independente;
- componente distribuído pelo Framework;
- outro mecanismo.

A decisão deve ser registrada por ADR quando houver evidência suficiente.

---

# 46. FFC e Domain Modules

```text
FFC
 ↓
implementação real
 ↓
dados reais
 ↓
segundo consumidor
 ↓
comparação
 ↓
eventual abstração
```

O FFC é ferramenta de descoberta arquitetural.

---

# 47. OpenAPI → TypeScript

```text
FastAPI
 ↓
OpenAPI
 ↓
openapi-typescript / Orval
 ↓
TypeScript
 ↓
SvelteKit
```

A escolha definitiva pode ser feita durante o primeiro FFC frontend.

---

# 48. SvelteKit

Arquivos fundamentais:

```text
src/app.d.ts
src/hooks.server.ts
src/hooks.client.ts
```

`App.Locals` representa o contexto necessário à camada de frontend da plataforma:

```text
user
tenant
session
application
platform permissions
```

Papéis e permissões específicos do domínio continuam sob responsabilidade do Product.

---

# 49. Tenant Resolution

Formas previstas:

```text
tenant1.menufly.com.br
app.innovfly.com/tenant1
cardapio.restaurante.com.br
```

`hooks.server.ts` resolve o contexto e o backend valida autorização.

---

# 50. SEO

O Skeleton pode reservar:

- metadata;
- canonical;
- Open Graph;
- JSON-LD;
- sitemap;
- robots;
- SSR.

Implementação detalhada conforme necessidade do Product.

---

# 51. Rate Limiting

Redis pode implementar limites por:

```text
IP
User
Tenant
Application
Endpoint
Plan
```

IAM deve possuir proteção especial contra brute force.

---

# 52. PostgreSQL

PostgreSQL é a fonte transacional principal.

Princípios:

- UUID;
- foreign keys;
- constraints;
- índices;
- transactions;
- migrations;
- JSONB quando apropriado.

---

# 53. UUID

UUID é decisão estrutural.

UUIDv7 deve ser avaliado antes do DDL definitivo, considerando geração, ordenação, índices, aplicação e PostgreSQL.

---

# 54. Multi-tenancy

Entidades multi-tenant devem possuir isolamento explícito.

Teste crítico:

> Tenant A nunca pode acessar dados do Tenant B mesmo conhecendo o UUID do recurso.

---

# 55. Soft Delete e lifecycle

Soft delete não deve ser aplicado cegamente a todas as entidades.

Cada entidade possui política própria de:

```text
operational status
logical deletion
retention
purge
anonymization
```

---

# 56. Backup e Disaster Recovery

A arquitetura prevê:

```text
backup
restore
RPO
RTO
```

A implementação operacional completa não deve bloquear o primeiro FFC quando ainda não houver necessidade crítica.

---

# 57. Infraestrutura local

Stack inicial prevista:

```text
PostgreSQL
Redis
MinIO
FastAPI
SvelteKit
```

Docker Compose deve permitir ambiente local reproduzível.

---

# 58. Seed e Bootstrap

Previstos:

```text
scripts/
├── seed.py
└── bootstrap.py
```

Devem ser idempotentes.

Somente dados necessários ao estágio atual precisam ser efetivamente criados.

---

# 59. Testes

Estrutura:

```text
unit
integration
e2e
```

Testes críticos desde o primeiro FFC:

- autenticação;
- isolamento de tenant;
- autorização da plataforma;
- autorização específica do Product;
- transações;
- Outbox;
- Storage quando implementado.

---

# 60. CI/CD

Skeleton:

```text
lint
type check
tests
security
build
release
```

A complexidade deve acompanhar a maturidade do Framework.

---

# 61. Observabilidade progressiva

```text
FFC
 ↓
logging + request_id
 ↓
metrics
 ↓
tracing
 ↓
OpenTelemetry
 ↓
Prometheus/Grafana
```

---

# 62. Capability RESERVED não é contrato

Uma Capability RESERVED não deve possuir:

- API pública;
- schema público;
- interface pública;
- modelo definitivo;
- banco definitivo;
- comportamento presumido.

Isso evita dependências sobre decisões ainda não validadas.

---

# 63. ADR

ADR é necessário para:

- decisões estruturais;
- mudança de localização de Capability;
- contratos públicos;
- extração de abstrações;
- tecnologias fundacionais;
- decisões difíceis de reverter.

Não é necessário para cada alteração trivial.

---

# 64. Processo de evolução

```text
Necessidade real
      ↓
Classificar
      ↓
Product ou Framework?
      ↓
Já existe Capability reservada?
      ├── SIM → implementar no local previsto
      └── NÃO → avaliar ADR
      ↓
Implementar
      ↓
Testar
      ↓
FFC validar
      ↓
Atualizar registro
      ↓
Versionar
```

---

# 65. Classificação de nova necessidade

Perguntas:

1. É regra de negócio do Product?
2. É infraestrutura transversal?
3. É decisão estrutural?
4. Já existe lugar reservado?
5. Existe consumidor real?
6. É caro desfazer?
7. Há evidência de reutilização?

---

# 66. Framework versus Product

Framework:

```text
Identity / IAM
Tenancy
Membership
Application Access
Platform Authorization
Entitlements
Storage
Outbox
Workers
Audit
capacidades transversais
```

Product:

```text
Product Authorization
Product Roles
Product Permissions
Domain Policies
regras de negócio
entidades de domínio
fluxos específicos
UX específica
integrações específicas
módulos específicos
```

---

# 67. Application versus Product

```text
Repository
    ↓
Product
    ↓
Application
    ↓
Tenant
    ↓
Membership
    ↓
User
```

---

# 68. Segurança de agentes

Regras:

1. Product não altera diretamente Framework.
2. Product não altera outro Product.
3. Framework não importa código de Product.
4. Workspace do agente deve ser limitado ao repositório em trabalho.
5. Alterações no Framework ocorrem em workspace próprio.
6. Segredos não devem estar disponíveis desnecessariamente.

---

# 69. Versionamento do Product

```text
MenuFly FFC-01
 ↓
MenuFly 0.1.0
 ↓
MenuFly FFC-02
 ↓
MenuFly 0.2.0
```

---

# 70. Versionamento conjunto

Uma evolução que modifica Framework e Product deve registrar ambos:

```text
Framework 0.2.0
MenuFly 0.3.0
```

---

# 71. Distribuição do Framework

A estratégia definitiva permanece aberta:

- template;
- pacote privado;
- múltiplos pacotes;
- outro mecanismo.

Não decidir por antecipação sem experiência real.

Registrar por ADR quando houver necessidade operacional.

---

# 72. Potencial extração de Capabilities

Quando uma Capability atingir maturidade suficiente:

```text
Capability
 ↓
IMPLEMENTED
 ↓
VALIDATED
 ↓
STABLE
 ↓
evidência de reutilização
 ↓
eventual extração
```

---

# 73. Domain Module versus Capability

Capability:

```text
IAM
Tenancy
RBAC
Storage
Outbox
```

Domain Module:

```text
Menu
Reserva
Display
Game
PausaTela
IMT
```

Não transformar domínio em infraestrutura apenas para compartilhá-lo.

---

# 74. Verticais

Verticais podem agrupar Products e Domain Modules relacionados.

Exemplos:

```text
GASTRO
COMERCIAL
EDUC
PESSOAL
BELEZA
```

Vertical não determina automaticamente reutilização de código.

---

# 75. Mesmo nome não significa mesmo domínio

"RESERVA" pode significar:

```text
mesa
profissional + serviço
recurso comercial
horário
```

Somente implementação real permite determinar o núcleo comum.

---

# 76. Regra de abstração

> **Não abstrair porque parece parecido. Abstrair porque comportamento, invariantes e responsabilidades provaram ser comuns.**

Duplicação inicial é aceitável.

---

# 77. Estado das decisões estruturais

Decisões estruturais e Capabilities utilizam o mesmo vocabulário de maturidade:

```text
RESERVED
    ↓
IMPLEMENTED
    ↓
VALIDATED
    ↓
STABLE
```

A diferença não está nos estados, mas no que cada estado implica.

Para uma **decisão estrutural**, chegar a `STABLE` significa que o contrato fundamental foi suficientemente validado e pode contribuir para a estabilidade necessária ao `Framework 1.0.0`.

Para uma **Capability**, chegar a `STABLE` significa que aquela capacidade específica amadureceu e pode ser protegida contra mudanças arbitrárias, mas isso **não condiciona o `Framework 1.0.0`**.

Exemplos:

```text
User global      → VALIDATED / STABLE
Tenant isolation → VALIDATED / STABLE
UUID strategy    → IMPLEMENTED / VALIDATED / STABLE
Membership       → VALIDATED / STABLE
```

Assim, mantemos um único vocabulário de maturidade para todo o Framework, evitando dois sistemas conceituais diferentes, enquanto preservamos a diferença de impacto entre decisões estruturais e Capabilities.

---

# 78. Critério para Framework 1.0.0

`1.0.0` significa:

> As decisões estruturais fundamentais do Framework estão suficientemente validadas para serem consideradas contratos estáveis.

Não significa que todas as Capabilities estejam STABLE.

---

# 79. Architecture Baseline versus Freeze

Não usar "freeze" para significar que a arquitetura não mudará.

Usar:

```text
Architecture Baseline
```

O Baseline é uma referência versionada que evolui através de FFCs.

---

# 80. Registro de maturidade

| Item | Estado | FFC | Observação |
|---|---|---|---|
| User global | RESERVED/IMPLEMENTED/VALIDATED/STABLE | — | decisão estrutural |
| Tenant | RESERVED/IMPLEMENTED/VALIDATED/STABLE | — | decisão estrutural |
| Membership | RESERVED/IMPLEMENTED/VALIDATED/STABLE | — | decisão estrutural |
| Application | RESERVED/IMPLEMENTED/VALIDATED/STABLE | — | decisão estrutural |
| UUID | RESERVED/IMPLEMENTED/VALIDATED/STABLE | — | decisão estrutural |
| IAM | RESERVED/IMPLEMENTED/VALIDATED/STABLE | — | Capability |
| Tenancy | RESERVED/IMPLEMENTED/VALIDATED/STABLE | — | Capability |
| RBAC | RESERVED/IMPLEMENTED/VALIDATED/STABLE | — | Capability |
| Storage | RESERVED/IMPLEMENTED/VALIDATED/STABLE | — | Capability |
| Outbox | RESERVED/IMPLEMENTED/VALIDATED/STABLE | — | Capability |
| Analytics | RESERVED/IMPLEMENTED/VALIDATED/STABLE | — | Capability |
| Insights | RESERVED/IMPLEMENTED/VALIDATED/STABLE | — | Capability |
| Billing | RESERVED/IMPLEMENTED/VALIDATED/STABLE | — | Capability |
| Realtime | RESERVED/IMPLEMENTED/VALIDATED/STABLE | — | Capability |
| Observability | RESERVED/IMPLEMENTED/VALIDATED/STABLE | — | Capability |

---

# 81. Primeiro FFC

O primeiro FFC deve exercitar decisões estruturais fundamentais do Framework.

Idealmente:

```text
User
Tenant
Membership
Application
IAM
RBAC básico
PostgreSQL
Storage quando necessário
Outbox quando necessário
```

Não precisa implementar todas as Capabilities previstas.

---

# 82. Estrutura física inicial

```text
backend/app/
├── core/
├── capabilities/
│   ├── iam/
│   ├── tenancy/
│   ├── rbac/
│   ├── audit/
│   ├── analytics/
│   ├── insights/
│   ├── billing/
│   ├── feature_flags/
│   ├── notifications/
│   └── observability/
├── shared/
├── integrations/
│   └── storage/
├── workers/
├── api/
└── main.py
```

Capability RESERVED pode conter somente:

```text
__init__.py
```

---

# 83. Estrutura física dos Products

```text
innovfly-menufly/
└── backend/
    └── app/
        ├── core/
        ├── modules/
        │   ├── menus/
        │   ├── products/
        │   ├── orders/
        │   └── kitchen/
        └── ...
```

---

# 84. Fases de implementação

```text
FASE 0
Architecture Baseline
        ↓
FASE 1
Framework Skeleton
        ↓
FASE 2
Framework FFC
        ↓
FASE 3
Product FFC
        ↓
FASE 4
Produto real
        ↓
FASE 5
Novas necessidades
        ↓
FASE 6
Evolução do Framework
```

---

# 85. FFC como ciclo recursivo

O mesmo princípio vale para:

```text
Framework
Capability
Product
Domain Module
```

Em cada camada:

```text
prever
 ↓
implementar mínimo
 ↓
executar
 ↓
observar
 ↓
validar
 ↓
evoluir
```

---

# 86. Princípio de aprendizado

> **O código executado por um consumidor real possui maior valor arquitetural do que uma abstração desenhada sem consumidor.**

Portanto:

```text
hipótese
    ↓
FFC
    ↓
evidência
    ↓
arquitetura
```

---

# 87. Princípio de reversibilidade

Decisões fáceis de desfazer devem permanecer flexíveis.

Decisões difíceis de desfazer devem receber maior investimento antes de dados reais.

---

# 88. ADRs prioritários

```text
0001-uuid-strategy
0002-multi-tenancy
0003-user-membership-model
0004-rbac
0005-transactional-outbox
0006-storage-abstraction
0007-framework-product-boundaries
0008-ai-workspace-boundaries
0009-ffc-methodology
0010-capability-maturity
0011-domain-abstraction-policy
0012-framework-distribution
```

---

# 89. O que permanece propositalmente aberto

Permanece aberto:

- forma definitiva de distribuição do Framework;
- momento de extração de Capabilities para pacotes;
- localização futura de Domain Modules compartilhados;
- implementação definitiva de Insights;
- engine de regras;
- stack completa de observabilidade;
- estratégia de Realtime;
- provider adicional de Storage;
- outras capacidades sem FFC consumidor.

Esses itens possuem espaço arquitetural previsto, mas não contrato definitivo.

---

# 90. Próxima fase

```text
v5 Architecture Baseline
        ↓
Framework Skeleton físico
        ↓
ERD do InnovFly Core
        ↓
revisão do ERD
        ↓
decisão UUID
        ↓
DDL PostgreSQL
        ↓
Alembic
        ↓
Docker
        ↓
Framework FFC
        ↓
primeiro Product FFC
```

O ERD deve priorizar decisões estruturais difíceis de desfazer.

---

# 91. Regra para criação de novos Products

Um novo Product nasce de uma versão conhecida do Framework:

```text
Framework
    │
    │ versão
    ▼
Product
    │
    ▼
FFC
    │
    ▼
domínio real
```

O Product não carrega Products anteriores.

---

# 92. Repositório de Product-Template

Existe uma terceira categoria de repositório, distinta de Framework e Product.

```text
innovfly-framework
        │
        │ fornece Capabilities
        │ (dependência contínua, versionada)
        ▼
      Product

innovfly-product-template
        │
        │ gera o scaffold inicial
        │ (cópia única na criação do repositório)
        ▼
      Product (no momento da criação)
```

Diferença fundamental: o Framework é dependência que o Product carrega enquanto existir. O product-template é usado uma vez, na criação do repositório, e não gera vínculo contínuo depois.

Por não criar acoplamento contínuo, a cautela de esperar um segundo consumidor antes de extrair (seções 42–44) não se aplica da mesma forma aqui — um gerador que só copia arquivos pode ser criado sem repetir a mesma decisão em cada Product.

O product-template referencia esta arquitetura para o "porquê" dos conceitos (FFC, Capability, Estados de maturidade) e mantém para si apenas o "como" documentar — os templates de spec (PRODUCT_SPEC, FEATURE_SPEC, VIEW_SPEC, SCREEN_SPEC).

---

# 93. Fronteira Public / Private

PUBLIC/PRIVATE é uma política de repositório, ortogonal ao Estado de maturidade e ao SemVer. `innovfly-framework` pode ser PUBLIC, estar em 0.2.0, e ter IAM = VALIDATED — as três coisas variam de forma independente.

```text
InnovFly
    │
    ├── PUBLIC
    │   ├── innovfly-framework
    │   └── innovfly-product-template
    │
    └── PRIVATE
        ├── innovfly-menufly
        ├── innovfly-agendafly
        ├── innovfly-reservafly
        └── ...
```

Pode ser público: código do Framework, a metodologia FLY FAST CORE, o Product-Template, documentação técnica, exemplos fictícios, ADRs públicos, testes.

Deve permanecer privado: todo Product, regras de negócio específicas, dados reais, configuração de produção, informação comercial, métricas internas, credenciais e segredos.

Regra obrigatória: nenhum Product, dado real ou informação comercial pode aparecer em código, teste, documentação, exemplo ou ADR de um repositório PUBLIC — não apenas como dependência de import (isso a seção 11 já cobre), mas em qualquer forma de conteúdo. Publicar o Framework não implica publicar os Products que o utilizam.

Esta seção define a fronteira agora porque o custo de não defini-la não é neutro: ao contrário de uma Capability adiável, um vazamento de conteúdo privado num repositório público não tem como ser desfeito depois. A publicação efetiva de qualquer repositório PUBLIC permanece condicionada a um FFC real que a justifique — a fronteira é registrada antes, a execução espera o gatilho, como o restante desta arquitetura.

---

# 94. Plataforma de Frontend: PWA por padrão

Todo novo Product inicia como PWA, servido pelo mesmo `innovfly-framework` (SvelteKit). "Framework inclui frontend" significa, por padrão, frontend web — não nativo.

Nativo (React Native, Flutter, ou equivalente) não é assumido nem descartado: é uma evolução possível, sujeita à mesma evidência que qualquer outra capacidade — só se justifica quando um FFC real mostrar que PWA não é suficiente (recurso de dispositivo que o navegador não expõe, ou performance/UX que PWA não entrega).

Quando isso acontecer, backend e contrato OpenAPI permanecem reaproveitáveis. O que não se aplica a um client nativo é a parte de SSR do Framework — `hooks.server.ts`, `hooks.client.ts`, resolução de tenant no SvelteKit — porque não existe SSR nesse contexto. Um Product nativo consome a Capability pela API, não pela camada de frontend do Framework.

---

# 95. Princípio final

> **Prever a arquitetura. Implementar somente o necessário. Validar em ambiente real. Evoluir o Framework através dos FFCs. Separar autorização da plataforma da autorização do domínio. Não abstrair domínio antes que implementações reais provem o que é comum.**

Operacionalmente:

```text
        PREVER
           ↓
        RESERVAR
           ↓
      IMPLEMENTAR
           ↓
        VALIDAR
           ↓
       ESTABILIZAR
           ↓
        VERSIONAR
           ↓
        REUTILIZAR
```

**O Skeleton dá previsibilidade.  
O FFC dá velocidade.  
O uso real dá evidência.  
O versionamento dá controle.  
A abstração só acontece quando o domínio a merece.**
