# Design

## Technical Approach

根目录新增 `docker-compose.yml`，仅包含 `db` 服务，使用 PostgreSQL 16 Alpine 镜像、持久化 volume、健康检查和 `.env`/默认环境变量。数据库端口默认映射 `5432`，可通过 `POSTGRES_PORT` 覆盖。

根目录脚本负责串联本地数据库流程：

- `db:up` / `db:down` / `db:logs` 管理 Docker Compose。
- `db:wait` 等待 TCP 端口可连接，避免迁移命令抢跑。
- `prisma:migrate:deploy` 执行已有 migration。
- `db:seed` 执行 Prisma seed。
- `db:smoke` 执行真实数据库 smoke 脚本。
- `db:bootstrap` 串联启动、等待、迁移、seed 和 smoke。
- `api:start:prisma` 使用 Prisma 仓储启动构建后的 API。

## Smoke Flow

`apps/api/prisma/smoke.mjs` 使用 `@prisma/client` 直接连接数据库，验证：

- 默认服务、门店和技师 seed 数据存在。
- 可以创建一条 smoke 订单。
- 可以创建一条结算台账。
- 对相同 `orderId + transactionId` 再次创建台账时触发唯一约束。
- smoke 数据在脚本结束时清理，避免污染本地开发库。

## Documentation

新增 `docs/runbooks/local-postgres.md`，以中文说明：

- 复制 `.env.example` 到 `.env`。
- 启动 Docker Compose 数据库。
- 运行迁移、seed 和 smoke。
- 构建并以 Prisma 仓储启动 API。
- 常见失败：Docker 未安装、端口占用、数据库未就绪、DATABASE_URL 不一致。

## Testing Strategy

新增静态运行时配置测试，读取 `docker-compose.yml`、`.env.example`、`package.json`、smoke 脚本和 runbook，验证关键配置存在。真实 PostgreSQL smoke 由 `npm run db:smoke` 手动或 CI 环境执行；默认 Jest 不依赖 Docker。
