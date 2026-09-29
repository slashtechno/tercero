# ADR-0001: Prisma 7 over Drizzle
**Status:** accepted 2026-09-29

**Context.** Postgres ORM for a project optimized for long-term human maintainability at small scale; the owner knows Prisma.

**Decision.** Prisma 7 (`prisma-client` generator, `@prisma/adapter-pg`, Bun runtime), wrapped in thin repositories in `packages/db`.

**Why.** `schema.prisma` doubles as readable documentation of the data model; `onDelete` rules are declarative; migrations are familiar; v7 dropped the Rust engine so Bun/serverless work fine. Drizzle's smaller bundle and SQL control don't outweigh familiarity here.

**Consequences.** Repositories are the only place Prisma queries live, so a later ORM swap touches one package. JSON columns are validated by zod, not by the ORM.
