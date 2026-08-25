# InnovFly — AI Development Policy

## Purpose
Defines how AI participates in InnovFly development without allowing undocumented architectural drift.

## Roles

### Human — Product Owner / Final Decision Maker
Defines business objectives, real-world problems, priorities, acceptable behavior and final decisions.

### ChatGPT — Product and Requirements Partner
Primarily reasons about the human problem before implementation:
```text
Real-world problem
→ Business rule
→ Requirement
→ Feature
→ Acceptance criteria
→ Specification
```
It may also perform independent architectural review when given the current project artifacts.

### Claude Code — Engineering and Architecture Partner
Operates inside the repository and may inspect code, analyze architecture, challenge assumptions, propose technical designs/ADRs, implement, refactor, test, run migrations and inspect Git diffs.

Claude Code is not restricted to code generation.

## Architectural changes
Claude may propose changes. Changes affecting Framework/Product boundaries, public contracts, identity/tenancy, authorization, multi-tenant isolation, structural database decisions, dependency boundaries or capability ownership must be explicitly identified and reviewed before becoming baseline decisions.

## Repository isolation
Claude Code operates on one repository at a time. A Product workspace must not directly modify the Framework. Framework requirements discovered by a Product should be documented and reviewed.

## Reserved capabilities
Respect:
`RESERVED → IMPLEMENTED → VALIDATED → STABLE`

RESERVED means an architectural position exists; it does not define an internal implementation or public contract.

## Testing
Generated code is not validated merely because it compiles. Report tests as:
- PASSOU
- FALHOU
- NÃO FOI POSSÍVEL EXECUTAR

The critical multi-tenant isolation invariant must be tested.

## Secrets
Never put secrets in source code, Git, documentation, `CLAUDE.md` or versioned fixtures.

## Shared project memory
Conversation history is not authoritative project memory. Persist important decisions in Architecture, Product/Feature Specs, ADRs, code and tests.

## Development cycle
```text
Problem
→ Product discussion
→ Specification
→ Technical analysis
→ Implementation
→ Tests
→ Real validation
→ Evidence
→ Decision
→ Git / ADR / updated specification
```

## Principle
AI accelerates reasoning and implementation; it does not replace explicit product or architectural decisions.
