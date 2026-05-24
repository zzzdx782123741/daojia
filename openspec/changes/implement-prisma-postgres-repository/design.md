# Design

## Technical Approach

在现有 `DaojiaRepository` 接口下新增 `PrismaDaojiaRepository`。服务层和控制器不感知底层实现，`AppModule` 根据 `DAOJIA_REPOSITORY_PROVIDER=prisma` 选择 Prisma 仓储，否则继续使用内存仓储。该选择方式保证本地和测试默认不需要数据库，同时允许部署环境接入 PostgreSQL。

Prisma Client 仍由 `apps/api/prisma/schema.prisma` 生成。新增 migration SQL 放在 `apps/api/prisma/migrations/<timestamp>_init/migration.sql`，用于创建 PostgreSQL 表、枚举、索引和唯一约束。`apps/api/prisma/seed.mjs` 用于插入默认佛山种子数据。

## Repository Behavior

`PrismaDaojiaRepository` MUST 实现：

- `reset()`：清空可变业务表并恢复默认佛山服务、门店和待审核技师。该方法仅用于测试和本地开发。
- 服务目录查询：只返回 active 服务。
- 订单创建和保存：把领域层 ISO 时间字符串映射为 PostgreSQL `DateTime`。
- 结算幂等：先按 `orderId + transactionId` 查询已有台账；创建时依赖数据库唯一约束兜底，捕获唯一冲突后返回既有台账。
- 审核和安全事件：保持与当前服务层错误语义兼容。

## Migration And Seed

migration MUST 创建以下关键约束：

- `SettlementLedger(orderId, transactionId)` 唯一，防止重复支付回调生成重复台账。
- 订单按 `customerId`、`serviceId`、`status`、`technicianId` 建索引。
- 安全事件按 `orderId` 和 `reporterRole + reporterId` 建索引。

seed 脚本 MUST 使用 upsert 写入：

- `service-shoulder-neck`
- `merchant-foshan-001`
- `tech-001`

## Testing Strategy

先新增 Prisma 仓储测试，使用轻量 fake Prisma delegate 验证仓储的映射、reset seed、结算幂等和唯一冲突兜底；测试先因 `PrismaDaojiaRepository` 不存在而失败。后续如果提供真实 `DATABASE_URL`，可再加数据库集成测试；本轮在无 PostgreSQL 环境下不阻塞。

同时新增模块选择测试，验证默认仓储是内存实现，设置 `DAOJIA_REPOSITORY_PROVIDER=prisma` 时会选择 Prisma 仓储。最后运行 Prisma schema 校验、生成、typecheck、Jest 和 build。
