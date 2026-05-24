# Tasks

- [x] 编写 OpenSpec proposal、design、tasks 和 local runtime spec。
- [x] 运行 `openspec validate enable-local-postgres-runtime --strict --no-interactive`。
- [x] RED：新增本地 PostgreSQL runtime 配置测试，覆盖 compose、env、脚本、smoke 和 runbook。
- [x] RED：运行目标测试并确认因配置缺失失败。
- [x] GREEN：新增 `docker-compose.yml` 和 `.env.example` 数据库变量。
- [x] GREEN：新增 TCP 等待脚本、数据库 smoke 脚本和 npm scripts。
- [x] GREEN：新增 `docs/runbooks/local-postgres.md`。
- [x] 运行目标测试、`npm run check`、`npm run build`。
- [x] 如 Docker 可用，运行 `npm run db:bootstrap`；否则说明未执行真实数据库验证。
- [x] 提交本次改动。
