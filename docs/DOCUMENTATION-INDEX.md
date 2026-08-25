# InnovFly — Documentation Index

InnovFly documentation is intentionally separated by purpose.

## Architecture
Answers: **How is InnovFly architecturally conceived?**

Example:
```text
architecture/
└── innovfly-framework-architecture-v5.4.0.md
```

Architecture defines boundaries, principles, lifecycle, capabilities, authorization, tenancy and structural decisions.

## Development
Answers: **How do we develop InnovFly?**

Examples:
```text
development/
├── DEVELOPMENT-ENVIRONMENT.md
├── REPOSITORY-STRUCTURE.md
└── AI-DEVELOPMENT.md
```

These define tooling, workspace organization, repository isolation and AI-assisted development.

## Specifications
Answers: **What should a Product or Feature do?**

Typical structure:
```text
specifications/
├── PRODUCT_SPEC.md
└── features/
    ├── FEATURE_*.md
    └── ...
```

Product Specs define Products. Feature Specs define functional behavior. Acceptance Criteria define verification.

## ADR
Answers: **Why did we make this architectural decision?**
```text
adr/
├── ADR-0001-*.md
├── ADR-0002-*.md
└── ...
```

## Physical placement

This index describes categories, not a single shared folder. Physical
location follows the Public/Private boundary (architecture v5.4.0,
section 92):

```text
innovfly-framework/docs/    → architecture/, development/, adr/, specifications/ (Framework-level)
innovfly-comprasfly/docs/   → specifications/, adr/ (Product-level)
```

`specifications/` is not exclusive to Product repositories. It can exist
in both, scoped by whoever owns the feature it describes:

- Framework repo → specifications of Framework-owned surfaces (e.g. the
  Platform Admin), not of any Product.
- Product repo → specifications of that Product's own functionality.

The category answers the same question ("what should this Product or
Feature do?") in both places; only the owner of the described feature
changes. This does not relax the Public/Private boundary: a
`specifications/` folder inside `innovfly-framework/docs/` must still
contain zero Product data — the same constraint already applied to
`architecture/` and `development/`. Architecture and Development are
generic methodology — safe in a PUBLIC repository. Specifications of a
Product carry real Product data (Shot Gastrobar) — those must stay in
the PRIVATE Product repository. Do not collapse Framework and Product
specs into one shared `docs/` folder.

## Principle
Do not use one document for every purpose. Keep Architecture, Development, Specifications and ADRs distinct so humans and AI agents can identify the authoritative source for each question.
