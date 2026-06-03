# AI API Gateway 部署前最终验收手册

本文档用于在 Ubuntu 云服务器上完成 AI API Gateway 的部署后验收。即使不熟悉后端开发，也可以按顺序执行。本文只验证现有功能，不接入真实支付，也不要把任何真实密码或 API Key 提交到 Git。

## 0. 开始前准备

准备以下信息：

- 一台已安装 Docker Engine 和 Docker Compose plugin 的 Ubuntu 云服务器。
- 一个已经解析到服务器公网 IP 的域名。
- 一个设为 **Private** 的 GitHub 仓库，以及仅具备必要权限的 deploy key。
- 一个可用的 OpenAI-compatible 上游 Provider 地址、Provider API Key 和上游模型名。
- 一个用于管理员登录的邮箱、强密码和显示名称。密码至少 12 个字符，建议由密码管理器生成。

安全组或防火墙只开放 SSH、`80/tcp` 和 `443/tcp`。不要把 PostgreSQL `5432`、Redis `6379`、API `4000` 或 Web `3000` 暴露到公网。

## 1. 下载代码并准备生产环境变量

```bash
git clone <your-private-repository-url> ai-api-gateway
cd ai-api-gateway
cp .env.production.example .env.production
chmod 600 .env.production
```

编辑 `.env.production`，替换每一个 `replace-with-*` 占位符。至少重点检查：

- `POSTGRES_PASSWORD`
- `DATABASE_URL` 中对应的数据库密码
- `JWT_SECRET`
- `API_KEY_HASH_SECRET`
- `PROVIDER_KEY_ENCRYPTION_SECRET`
- `RATE_LIMIT_API_KEY_RPM`
- `RATE_LIMIT_IP_RPM`

密钥应彼此独立。不要把 `.env.production` 发到聊天工具、写入文档或提交到 Git。

执行以下命令确认环境文件仍被 Git 忽略：

```bash
git check-ignore .env .env.production
```

输出中应包含 `.env` 和 `.env.production`。

## 2. 启动 PostgreSQL 和 Redis

```bash
docker compose --env-file .env.production -f docker-compose.prod.yml up -d postgres redis
docker compose --env-file .env.production -f docker-compose.prod.yml ps
```

等待 PostgreSQL 和 Redis 显示为 healthy。如果没有变为 healthy，查看日志：

```bash
docker compose --env-file .env.production -f docker-compose.prod.yml logs --tail=100 postgres redis
```

## 3. 构建镜像并初始化演示数据

先构建 API 和 Web 镜像：

```bash
docker compose --env-file .env.production -f docker-compose.prod.yml build api web
```

然后使用脚本执行 production migrate、seed 和管理员创建。下面的密码只是占位符，运行时必须换成自己的强密码：

```bash
ADMIN_EMAIL='admin@example.com' \
ADMIN_PASSWORD='replace-with-your-own-strong-password' \
ADMIN_NAME='Administrator' \
BOOTSTRAP_MODE=docker \
./scripts/bootstrap-demo.sh
```

脚本不会写入固定管理员密码。执行成功后，管理员账号已可用于后台登录。Seed 会创建演示 Provider、模型、Channel 和基础设置；演示值仍需要在后台检查并按需替换。

如果是在已经安装 Node.js 依赖的本机开发环境初始化，可省略 `BOOTSTRAP_MODE=docker`，脚本会直接运行 npm 命令。

## 4. 启动 API、Web 和 Nginx

```bash
docker compose --env-file .env.production -f docker-compose.prod.yml up -d api web nginx
docker compose --env-file .env.production -f docker-compose.prod.yml ps
```

所有服务都应处于 running 状态，API 应最终显示 healthy。异常时查看日志：

```bash
docker compose --env-file .env.production -f docker-compose.prod.yml logs --tail=200 api web nginx
```

生产环境还应按项目 README 的 Phase 6 说明配置 DNS 和 HTTPS 证书。正式上线必须使用 HTTPS。

## 5. 先验证基础健康状态

将域名保存到变量：

```bash
export API_BASE_URL='https://your-domain.example'
```

调用三个健康接口：

```bash
curl -sS "$API_BASE_URL/health"
curl -sS "$API_BASE_URL/health/db"
curl -sS "$API_BASE_URL/health/redis"
```

三个请求都应成功。`/health/db` 失败表示 API 无法访问 PostgreSQL；`/health/redis` 失败表示 Redis 不可用，此时限流可能降级为单 API 进程内存模式，不应继续正式上线。

## 6. 登录后台并配置网关

浏览器打开：

```text
https://your-domain.example/sign-in
```

使用第 3 步通过环境变量创建的管理员账号登录，然后依次完成：

1. 打开 `/admin/providers`，新增或检查 Provider。填写真实 OpenAI-compatible Base URL 和 Provider Key。保存后 Key 只显示脱敏值。
2. 打开 `/admin/models`，新增或检查模型。记录模型 `slug`，例如 `production-chat`。
3. 打开 `/admin/channels`，将模型绑定到 Provider，填写真实上游模型名。
4. 确认 Provider、模型和 Channel 都为 `ACTIVE`。

不要把 Provider Key 写入本手册、Git 提交、Issue 或截图。

## 7. 准备测试用户、余额和平台 API Key

可以在浏览器注册普通用户，也可以调用接口：

```bash
curl -sS -X POST "$API_BASE_URL/api/auth/register" \
  -H 'Content-Type: application/json' \
  -d '{"name":"Acceptance User","email":"acceptance@example.com","password":"replace-with-a-test-user-password"}'
```

管理员登录并查询用户 ID：

```bash
ADMIN_JWT=$(curl -sS -X POST "$API_BASE_URL/api/auth/login" \
  -H 'Content-Type: application/json' \
  -d '{"email":"admin@example.com","password":"replace-with-your-admin-password"}' \
  | python3 -c 'import json, sys; print(json.load(sys.stdin)["jwt"]["accessToken"])')

USER_ID=$(curl -sS "$API_BASE_URL/api/admin/users?email=acceptance@example.com" \
  -H "Authorization: Bearer $ADMIN_JWT" \
  | python3 -c 'import json, sys; print(json.load(sys.stdin)["items"][0]["id"])')
```

给测试用户增加少量人工测试余额：

```bash
curl -sS -X POST "$API_BASE_URL/api/admin/users/$USER_ID/balance-adjustments" \
  -H 'Content-Type: application/json' \
  -H "Authorization: Bearer $ADMIN_JWT" \
  -d '{"amount":"10.000000","type":"RECHARGE","description":"Deployment acceptance manual recharge"}'
```

本项目不实现真实支付。该操作只是管理员人工调整测试余额。

测试用户登录并创建平台 API Key：

```bash
JWT=$(curl -sS -X POST "$API_BASE_URL/api/auth/login" \
  -H 'Content-Type: application/json' \
  -d '{"email":"acceptance@example.com","password":"replace-with-a-test-user-password"}' \
  | python3 -c 'import json, sys; print(json.load(sys.stdin)["jwt"]["accessToken"])')

PLATFORM_API_KEY=$(curl -sS -X POST "$API_BASE_URL/api/api-keys" \
  -H 'Content-Type: application/json' \
  -H "Authorization: Bearer $JWT" \
  -d '{"name":"Deployment acceptance"}' \
  | python3 -c 'import json, sys; print(json.load(sys.stdin)["key"])')
```

平台 API Key 明文只显示一次。将它存入密码管理器，不要提交到 Git。

## 8. 运行自动 Smoke Test

指定刚才创建的平台 API Key 和后台配置的模型 `slug`：

```bash
API_BASE_URL="$API_BASE_URL" \
PLATFORM_API_KEY="$PLATFORM_API_KEY" \
TEST_MODEL='your-model-slug' \
TEST_PROMPT='Reply with OK for the deployment smoke test.' \
./scripts/smoke-test.sh
```

脚本会依次检查：

1. `GET /health`
2. `GET /health/db`
3. `GET /health/redis`
4. `GET /v1/models`
5. `POST /v1/chat/completions`

每一步都会输出 `[PASS]` 或 `[FAIL]`。全部通过时脚本退出码为 `0`；任意一步失败时脚本退出码为非零，并输出失败响应以便排查。

## 9. 查看日志和账单

浏览器中检查：

- `/dashboard/logs`：测试用户请求日志。
- `/dashboard/billing`：测试用户余额流水。
- `/admin/logs`：管理员查看全站请求日志。
- `/admin/billing`：管理员查看全站余额流水。

也可以查看容器日志：

```bash
docker compose --env-file .env.production -f docker-compose.prod.yml logs --tail=200 api nginx
```

确认刚才的 `/v1/chat/completions` 调用可被找到，并确认测试用户余额发生符合预期的变化。

## 10. 测试限流

在维护窗口中临时把 `.env.production` 中的限流值调低，例如：

```env
RATE_LIMIT_API_KEY_RPM=2
RATE_LIMIT_IP_RPM=3
```

重新创建 API 容器使配置生效：

```bash
docker compose --env-file .env.production -f docker-compose.prod.yml up -d --force-recreate api
```

短时间内重复调用 Chat Completions，确认超过阈值后收到 HTTP `429`。完成后把限流值恢复为生产值，再次重新创建 API 容器。

## 11. 最终上线确认

上线前逐项勾选：

- [ ] GitHub 仓库已设为 Private。
- [ ] `.env.production` 已配置，权限为 `600`。
- [ ] `.env`、`.env.production`、真实证书和真实 Key 均未提交。
- [ ] PostgreSQL、Redis、API、Web 和 Nginx 均正常运行。
- [ ] Migration 已运行。
- [ ] 管理员可登录后台。
- [ ] Provider、模型和 Channel 均已配置并启用。
- [ ] 测试用户已有少量人工余额和平台 API Key。
- [ ] Smoke test 全部通过。
- [ ] 用户侧与管理员侧日志、账单均可查看。
- [ ] 限流测试已通过，并已恢复生产阈值。
- [ ] HTTPS 已启用，只开放必要公网端口。
