# Tasks

- [x] 编写 OpenSpec proposal、design、tasks 和 persistence spec 增量。
- [x] 运行 `openspec validate implement-prisma-postgres-repository --strict --no-interactive`。
- [x] RED：新增 Prisma 仓储测试，覆盖 reset seed、支付幂等、唯一冲突兜底和字段映射。
- [x] RED：新增仓储 provider 选择测试。
- [x] RED：运行目标测试并确认因缺少 Prisma 仓储/选择器失败。
- [x] GREEN：新增 Prisma migration SQL 和 seed 脚本。
- [x] GREEN：实现 `PrismaDaojiaRepository`。
- [x] GREEN：更新 `AppModule` 仓储选择逻辑和 Prisma 连接条件。
- [x] 更新 npm 脚本，确保 `prisma:validate`、`prisma:generate`、`check` 和 `build` 覆盖 Prisma。
- [x] 运行 `npm run prisma:validate`、`npm run prisma:generate`、`npm run check`、`npm run build`。
- [x] 提交改动，并说明真实 PostgreSQL 连接验证是否已执行。
