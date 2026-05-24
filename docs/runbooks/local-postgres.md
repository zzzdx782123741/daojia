# 本地 PostgreSQL 运行手册

本文用于把本地环境从“代码可编译”推进到“真实 PostgreSQL 可验证”。默认数据库仅用于开发和联调，不承载生产数据。

## 前置条件

- 已安装 Docker Desktop，并能运行 `docker compose`。
- 已执行 `npm install`。
- 工作目录位于项目根目录。

## 环境变量

复制示例环境文件：

```bash
cp .env.example .env
```

默认配置会连接本地 PostgreSQL：

```bash
DATABASE_URL="postgresql://daojia:daojia@localhost:5432/daojia?schema=public"
DAOJIA_REPOSITORY_PROVIDER=prisma
```

如果本机 `5432` 端口被占用，修改 `.env` 中的 `POSTGRES_PORT` 和 `DATABASE_URL`，两处端口必须保持一致。

## 启动和初始化

一条命令完成数据库启动、等待、迁移、seed 和 smoke：

```bash
npm run db:bootstrap
```

等价的分步命令：

```bash
npm run db:up
npm run db:wait
npm run prisma:migrate:deploy
npm run db:seed
npm run db:smoke
```

`db:smoke` 会验证默认佛山服务、门店、技师数据存在，并创建一条临时订单和结算台账，确认 `orderId + transactionId` 唯一约束生效，然后清理临时数据。

## 启动 Prisma 仓储 API

先构建：

```bash
npm run build
```

再使用 Prisma 仓储启动 API：

```bash
npm run api:start:prisma
```

该命令会设置 `DAOJIA_REPOSITORY_PROVIDER=prisma`，让 API 访问 PostgreSQL，而不是默认内存仓储。

## 常用维护命令

查看数据库日志：

```bash
npm run db:logs
```

关闭数据库容器：

```bash
npm run db:down
```

保留 volume 时再次 `npm run db:up` 会复用旧数据。如需清空本地数据，可以在确认无重要数据后手动删除 Docker volume：`daojia_daojia-postgres-data`。

## 故障排查

### Docker 未安装

如果 `npm run db:up` 提示找不到 `docker`，先安装 Docker Desktop，并确认终端中 `docker compose version` 可用。

### 端口被占用

如果 PostgreSQL 无法绑定 `5432`，修改 `.env`：

```bash
POSTGRES_PORT=15432
DATABASE_URL="postgresql://daojia:daojia@localhost:15432/daojia?schema=public"
```

然后重新运行：

```bash
npm run db:bootstrap
```

### 数据库未就绪

如果迁移提示无法连接数据库，先运行：

```bash
npm run db:wait
```

确认 TCP 端口可连接后，再运行 `npm run prisma:migrate:deploy`。

### DATABASE_URL 不一致

`docker-compose.yml` 的 `POSTGRES_DB`、`POSTGRES_USER`、`POSTGRES_PASSWORD`、`POSTGRES_PORT` 必须和 `DATABASE_URL` 一致。修改 `.env` 后建议重新打开终端或显式导出变量，避免旧环境变量覆盖 `.env`。
