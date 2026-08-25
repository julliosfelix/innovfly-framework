# InnovFly — Development Environment

## Purpose
Defines the local environment used to develop the InnovFly Framework and Products. It complements, but does not replace, the architecture baseline.

## Workspace
```text
D:\Dev\InnovFly\
├── framework\
│   └── innovfly-framework\
├── products\
│   └── innovfly-comprasfly\
└── templates\
    └── innovfly-product-template\
```

`D:\Dev\InnovFly` is a workspace root, not a Git repository.

## Tools
- **Git:** local version control; each repository has its own history.
- **GitHub:** remote hosting, branches, pull requests and releases.
- **Docker Desktop:** reproducible local infrastructure.
- **PostgreSQL:** primary relational database; preferably run through Docker locally.
- **Redis:** available for capabilities that require cache, sessions, rate limiting, jobs or Pub/Sub.
- **Python + FastAPI:** backend runtime/API stack.
- **Node.js + SvelteKit:** frontend runtime/tooling.
- **Claude Code:** AI engineering agent; one repository per workspace.

## Environment separation
Development and production must remain separate. Never commit secrets. Version `.env.example`, not real `.env` files.

## Initial validation
Before Product implementation, verify Git, GitHub remote access, Docker, PostgreSQL, Redis when required, Python/backend dependencies, Node/frontend dependencies, and existing tests.

Unavailable infrastructure must be reported as unavailable, not as successfully tested.

## FFC principle
The development environment may be broader than the current implementation. The FFC implements only what its current stage requires.
