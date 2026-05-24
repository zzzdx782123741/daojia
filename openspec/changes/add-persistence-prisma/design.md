# Design

## Technical Approach

Prisma schema 放在 `apps/api/prisma/schema.prisma`，datasource 使用 PostgreSQL，枚举与 `packages/shared` 的角色、订单状态和收费模型保持同名。schema 先表达可迁移的数据结构，不强制本地测试连接数据库。

API 增加三层边界：

- `DaojiaRepository`：定义服务目录、商家/技师审核、订单、结算和安全事件的数据访问契约。
- `InMemoryDaojiaRepository`：作为测试和无数据库开发环境的默认实现，替代原先裸露的 `appState` 数组。
- `DaojiaService`：承载下单、支付回调、派单、履约、安全事件、审核和查询等业务流程，控制器只负责 HTTP 参数、角色校验和异常映射。

## Data Model

Prisma 模型覆盖当前 MVP 行为：

- `ServiceItem`：服务名称、城市、时长、金额、收费模型和上下架状态。
- `Merchant`：门店名称和审核状态。
- `Technician`：技师名称、审核状态和可选门店归属。
- `BookingOrder`：客户、服务、预约时间、地址、金额、收费模型、状态和指派技师。
- `SettlementLedger` / `SettlementEntry`：支付交易号、订单关联和分账明细；同一 `orderId + transactionId` MUST 唯一。
- `SafetyEvent`：订单、上报角色、上报人、原因和时间。

`state.ts` 不再作为控制器依赖。短期保留内存仓储是为了让 TDD、CI 和本地开发不被数据库安装阻塞；真实 PostgreSQL 仓储可以在下一轮基于同一接口替换。

## Error Handling

仓储方法找不到实体时抛出语义化错误，服务层保持订单状态机、技师审核、指派校验和支付回调幂等规则。控制器继续把业务错误映射为 `404`、`409` 或 `403`，对外响应形状不做破坏性变更。

## Testing Strategy

先新增服务/仓储测试，证明服务层能通过仓储完成下单、支付幂等落账、技师履约和安全事件状态变更。测试必须先因缺少仓储/服务实现而失败，再实现最小代码通过。

随后更新现有 API e2e 测试，通过 Nest 注入的仓储重置种子数据，不再直接导入 `appState`。最终运行 OpenSpec、Prisma schema、typecheck、Jest 和 build 验证。
