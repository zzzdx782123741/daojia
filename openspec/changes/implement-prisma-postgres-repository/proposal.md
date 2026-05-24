# implement-prisma-postgres-repository

## Why

`add-persistence-prisma` 已经建立 Prisma schema 和仓储接口，但 API 默认仍使用内存仓储。下一步需要把 PostgreSQL 落地路径补齐：真实 Prisma 仓储、migration、seed 和运行时切换方式。这样后续订单、支付回调、审核和安全事件才能进入可审计、可恢复、可迁移的数据层。

## What

- 新增 Prisma migration SQL，创建佛山 MVP 的服务、门店、技师、订单、结算和安全事件表。
- 新增 Prisma 仓储实现，完整实现现有 `DaojiaRepository` 契约。
- 新增数据库 seed 脚本，写入默认佛山服务、门店和待审核技师。
- 通过环境变量选择仓储：默认内存仓储，配置后使用 Prisma/PostgreSQL 仓储。
- 更新脚本，确保 schema 校验、Client 生成、typecheck、test 和 build 能稳定运行。

## Non-Goals

- 不在本轮处理 uni-app 依赖漏洞。
- 不改动后台和小程序业务 UI。
- 不接入真实微信支付、退款或支付验签。
- 不新增多城市、多租户隔离或生产级数据库运维脚本。

## Success Criteria

- `openspec validate implement-prisma-postgres-repository --strict --no-interactive` 通过。
- 新增测试先失败，随后在 Prisma 仓储实现后通过。
- `npm run prisma:validate`、`npm run prisma:generate`、`npm run check`、`npm run build` 通过。
- 如果本机没有 PostgreSQL，最终说明未运行真实数据库连接验证。
