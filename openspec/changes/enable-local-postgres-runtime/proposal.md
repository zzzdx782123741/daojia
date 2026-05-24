# enable-local-postgres-runtime

## Why

项目已经具备 Prisma schema、migration、seed 和 Prisma 仓储，但本机尚未有可复现的 PostgreSQL 启动与验证路径。没有统一的本地数据库运行方式，后续 API 联调、端侧接入和真实数据流验证都会停留在“代码可编译”，无法进入“环境可落地”。

## What

- 使用 Docker Compose 定义本地 PostgreSQL 服务。
- 更新 `.env.example`，提供数据库、Prisma 仓储和 API 启动所需变量。
- 新增数据库启动、等待、迁移、seed、smoke 和 Prisma API 启动脚本。
- 新增真实数据库 smoke 脚本，验证 seed 数据、订单写入和支付台账唯一约束。
- 新增本地 PostgreSQL runbook，给出从零启动到验证 API 的命令顺序。

## Non-Goals

- 不处理 uni-app 依赖漏洞。
- 不新增业务接口或端侧页面。
- 不引入生产级数据库备份、监控、权限分层或云部署。
- 不强制默认测试依赖 Docker；没有 Docker 的环境仍可运行现有单测。

## Success Criteria

- `openspec validate enable-local-postgres-runtime --strict --no-interactive` 通过。
- 新增测试先失败，随后在配置、脚本和文档补齐后通过。
- `npm run check`、`npm run build` 通过。
- 如果当前机器没有 Docker，最终明确说明未执行 `db:bootstrap` 和真实 PostgreSQL smoke。
