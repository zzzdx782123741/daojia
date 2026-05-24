# Tasks

- [x] 编写 OpenSpec proposal、design、tasks 和 persistence capability spec。
- [x] 运行 `openspec validate add-persistence-prisma --strict --no-interactive` 并修复规格错误。
- [x] RED：新增仓储/服务测试，覆盖种子数据、支付回调幂等、技师履约和安全事件。
- [x] RED：运行目标测试并确认因缺少仓储/服务实现而失败。
- [x] GREEN：新增 Prisma PostgreSQL schema、Prisma 依赖和校验脚本。
- [x] GREEN：实现 `DaojiaRepository`、内存仓储和 `DaojiaService`，让控制器改为依赖服务层。
- [x] GREEN：更新 API e2e 测试通过 Nest 注入仓储重置测试数据。
- [x] 运行 `npm run prisma:validate`、`npm run typecheck`、`npm test`、`npm run build`。
- [x] 更新任务清单状态并说明真实 PostgreSQL 尚未启动验证。
