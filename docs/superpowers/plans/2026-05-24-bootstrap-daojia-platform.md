# Bootstrap Daojia Platform Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the SDD + TDD bootstrap for a Foshan home massage transaction MVP with user, technician, merchant, city operator, and platform roles.

**Architecture:** OpenSpec captures requirements under `openspec/changes/bootstrap-daojia-platform`. The codebase is an npm workspace with shared domain rules, a NestJS API, a Vue admin shell, and a uni-app miniapp shell.

**Tech Stack:** TypeScript, NestJS, PostgreSQL/Prisma-ready domain boundaries, Vue 3, uni-app, Jest, Supertest, OpenSpec.

---

### Task 1: SDD Documentation

**Files:**
- Create: `openspec/project.md`
- Create: `openspec/changes/bootstrap-daojia-platform/proposal.md`
- Create: `openspec/changes/bootstrap-daojia-platform/design.md`
- Create: `openspec/changes/bootstrap-daojia-platform/tasks.md`
- Create: `openspec/changes/bootstrap-daojia-platform/specs/*/spec.md`

- [ ] Write OpenSpec proposal, design, tasks, and capability specs.
- [ ] Run `npm run openspec:validate`.
- [ ] Fix validation errors before coding.

### Task 2: Workspace Skeleton

**Files:**
- Create: `package.json`
- Create: `tsconfig.base.json`
- Create: `jest.config.cjs`
- Create: `packages/shared/package.json`
- Create: `apps/api/package.json`
- Create: `apps/admin/package.json`
- Create: `apps/miniapp/package.json`

- [ ] Create workspace config.
- [ ] Add test and typecheck commands.
- [ ] Run `npm install`.

### Task 3: Shared Domain TDD

**Files:**
- Test: `packages/shared/src/domain.spec.ts`
- Create: `packages/shared/src/index.ts`

- [ ] Write failing tests for roles, order status transitions, and fee model exclusivity.
- [ ] Run shared tests and confirm failure.
- [ ] Implement enums, transition guard, and settlement calculation.
- [ ] Run shared tests and confirm pass.

### Task 4: API Core TDD

**Files:**
- Test: `apps/api/src/app.e2e-spec.ts`
- Create: `apps/api/src/*.ts`

- [ ] Write failing API tests for role access, order payment, idempotent callbacks, technician audit, fulfillment, and safety reporting.
- [ ] Run API tests and confirm failure.
- [ ] Implement minimal NestJS controllers, guards, services, and in-memory store.
- [ ] Run API tests and confirm pass.

### Task 5:端侧骨架

**Files:**
- Create: `apps/admin/src/App.vue`
- Create: `apps/miniapp/src/pages/*/index.vue`

- [ ] Create admin shell for audits, orders, settlements, and services.
- [ ] Create miniapp role pages for customer, technician, and merchant workbench.
- [ ] Run typecheck.
