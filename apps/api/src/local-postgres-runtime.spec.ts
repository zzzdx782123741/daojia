import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const rootDir = join(__dirname, '../../..');

describe('local PostgreSQL runtime configuration', () => {
  it('defines a Docker Compose PostgreSQL service with healthcheck and persistent volume', () => {
    const compose = readProjectFile('docker-compose.yml');

    expect(compose).toContain('postgres:16-alpine');
    expect(compose).toContain('POSTGRES_DB: ${POSTGRES_DB:-daojia}');
    expect(compose).toContain('POSTGRES_USER: ${POSTGRES_USER:-daojia}');
    expect(compose).toContain('POSTGRES_PASSWORD: ${POSTGRES_PASSWORD:-daojia}');
    expect(compose).toContain('${POSTGRES_PORT:-5432}:5432');
    expect(compose).toContain('pg_isready');
    expect(compose).toContain('daojia-postgres-data:/var/lib/postgresql/data');
  });

  it('documents Prisma repository and database variables in env example', () => {
    const envExample = readProjectFile('.env.example');

    expect(envExample).toContain('POSTGRES_HOST=127.0.0.1');
    expect(envExample).toContain('POSTGRES_PORT=5432');
    expect(envExample).toContain('POSTGRES_DB=daojia');
    expect(envExample).toContain('POSTGRES_USER=daojia');
    expect(envExample).toContain('POSTGRES_PASSWORD=daojia');
    expect(envExample).toContain(
      'DATABASE_URL="postgresql://daojia:daojia@localhost:5432/daojia?schema=public"',
    );
    expect(envExample).toContain('DAOJIA_REPOSITORY_PROVIDER=prisma');
  });

  it('provides npm scripts for database bootstrap and Prisma-backed API startup', () => {
    const packageJson = JSON.parse(readProjectFile('package.json')) as {
      scripts: Record<string, string>;
    };

    expect(packageJson.scripts['db:up']).toBe('docker compose up -d db');
    expect(packageJson.scripts['db:wait']).toBe('node scripts/wait-for-tcp.mjs');
    expect(packageJson.scripts['db:bootstrap']).toBe(
      'npm run db:up && npm run db:wait && npm run prisma:migrate:deploy && npm run db:seed && npm run db:smoke',
    );
    expect(packageJson.scripts['db:smoke']).toContain('apps/api/prisma/smoke.mjs');
    expect(packageJson.scripts['api:start:prisma']).toContain(
      'DAOJIA_REPOSITORY_PROVIDER=prisma',
    );
  });

  it('provides a smoke script that checks seed data and settlement uniqueness', () => {
    const smoke = readProjectFile('apps/api/prisma/smoke.mjs');

    expect(smoke).toContain('service-shoulder-neck');
    expect(smoke).toContain('merchant-foshan-001');
    expect(smoke).toContain('tech-001');
    expect(smoke).toContain('orderId_transactionId');
    expect(smoke).toContain('P2002');
    expect(smoke).toContain('cleanupSmokeData');
  });

  it('documents the local PostgreSQL workflow in Chinese', () => {
    const runbook = readProjectFile('docs/runbooks/local-postgres.md');

    expect(runbook).toContain('本地 PostgreSQL 运行手册');
    expect(runbook).toContain('npm run db:bootstrap');
    expect(runbook).toContain('npm run api:start:prisma');
    expect(runbook).toContain('端口被占用');
    expect(runbook).toContain('Docker 未安装');
  });
});

function readProjectFile(path: string): string {
  return readFileSync(join(rootDir, path), 'utf8');
}
