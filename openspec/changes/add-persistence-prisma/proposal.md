# add-persistence-prisma

## Why

当前 API 使用 `apps/api/src/state.ts` 的进程内数组保存服务、订单、支付回调、结算和安全事件。该方式无法支撑审计、重启后恢复、并发幂等约束和后续 PostgreSQL 部署，也让控制器直接承担数据访问职责。

## What

- 引入面向 PostgreSQL 的 Prisma schema，覆盖佛山 MVP 已有的服务、商家、技师、订单、结算台账和安全事件。
- 在 API 内新增仓储接口和业务服务层，控制器通过服务执行业务，不再直接读写 `appState`。
- 提供测试/本地默认可用的内存仓储实现，保持现有 API 行为和 TDD 闭环不依赖本机 PostgreSQL。
- 增加 Prisma 校验脚本和数据库连接示例，为后续迁移、真实 PostgreSQL 仓储和部署做准备。

## Non-Goals

- 不要求本轮启动真实 PostgreSQL 实例或执行线上迁移。
- 不接入真实微信支付、退款或电子合同。
- 不改动管理后台和小程序页面交互。
- 不扩大到多城市、多租户计费或全国化模型。

## Success Criteria

- `openspec validate add-persistence-prisma --strict --no-interactive` 通过。
- 新增测试先失败，随后在仓储/服务实现后通过。
- 现有 API e2e 行为保持一致，支付回调幂等仍只生成一条结算台账。
- `npm run prisma:validate`、`npm run typecheck`、`npm test` 通过。
