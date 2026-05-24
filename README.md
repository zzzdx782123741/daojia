# 到家按摩平台

佛山单城起步的合规联营 SaaS + 严选订单平台。第一版采用 SDD + TDD 工作流：OpenSpec 定义规格，测试先行，实现交易闭环 MVP。

## 项目结构

- `openspec/`：规格驱动开发文档
- `apps/api`：NestJS 后端 API
- `apps/admin`：运营/平台/门店管理后台
- `apps/miniapp`：微信小程序端，按角色展示用户、技师、门店工作台
- `packages/shared`：共享类型、枚举、订单状态和结算规则

## 常用命令

- `npm install`
- `npm test`
- `npm run typecheck`
- `npm run openspec:validate`
- `npm run check`
