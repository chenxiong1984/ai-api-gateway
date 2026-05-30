# AI API Gateway

AI API Gateway 是一个 Web SaaS 版 AI API 聚合网关平台骨架，目标是为团队提供统一模型接入、API Key 管理、价格展示、请求日志、余额计量和管理后台能力。

> Phase 3 已将 `/v1/chat/completions` 从 mock response 升级为可转发到 OpenAI-compatible 上游的基础网关：平台 API Key 校验、Provider/ModelChannel 选择、非流式转发、usage 记账、余额扣费和请求日志。当前仍不实现真实支付、stream 转发、复杂 fallback、图片/音频/embedding。

## 技术栈

- Monorepo: npm workspaces
- Frontend: Next.js 14 App Router + React 18 + TypeScript + Tailwind CSS + shadcn/ui 风格组件
- Backend: NestJS 10 + TypeScript
- Database: Prisma 5 + PostgreSQL
- Cache/Queue Ready: Redis
- Deploy: Docker Compose

## 项目结构

```txt
apps/web           Next.js 前端应用
apps/api           NestJS 后端应用
packages/shared    前后端共享类型
prisma             Prisma schema 与 seed
docker             PostgreSQL / Redis 配置
docker-compose.yml 本地容器编排
```

## 本地启动

### 1. 安装依赖

建议使用 Node.js 20 LTS（与 Dockerfile 保持一致）和 npm 10+。

```bash
npm install
```

### 2. 准备环境变量

```bash
cp .env.example .env
```

关键变量：

```env
DATABASE_URL=postgresql://ai_gateway:ai_gateway_password@localhost:5432/ai_api_gateway?schema=public
REDIS_URL=redis://localhost:6379
API_PORT=4000
NEXT_PUBLIC_API_BASE_URL=http://localhost:4000
JWT_SECRET=replace-with-a-long-random-secret
JWT_EXPIRES_IN=7d
OPENAI_API_KEY=
```

`.env` 不应提交到 Git。

### 3. 启动 PostgreSQL 和 Redis

```bash
docker compose up -d postgres redis
```

PostgreSQL 默认监听 `localhost:5432`，Redis 默认监听 `localhost:6379`。

### 4. 初始化 Prisma

```bash
npm run prisma:generate
npm run prisma:migrate
npm run prisma:seed
```

Seed 会初始化：

- 管理员账号：`admin@example.com` / `Admin123456`
- 默认用户分组：`Default`
- 示例模型：`gpt-4o-mini`、`claude-3-5-sonnet`、`deepseek-chat`
- 示例 Provider：`Demo OpenAI Compatible Provider`（`baseUrl=https://api.openai.com`，API Key 从 `OPENAI_API_KEY` 读取，缺失时使用 dummy）
- 示例模型通道：`gpt-4o-mini` -> `gpt-4o-mini`，priority=1，status=ACTIVE

### 5. 启动后端 API

```bash
npm run dev:api
```

后端默认地址：<http://localhost:4000>

业务 API 使用 `/api` 前缀，例如：

- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me`
- `POST /api/api-keys`
- `GET /api/billing/balance`
- `GET /api/models`

OpenAI 兼容网关保持无 `/api` 前缀：

- `GET /v1/models`
- `POST /v1/chat/completions`

### 6. 启动前端 Web

```bash
npm run dev:web
```

前端默认地址：<http://localhost:3000>

常用页面：

- 首页：<http://localhost:3000>
- 登录：<http://localhost:3000/sign-in>
- 注册：<http://localhost:3000/sign-up>
- 控制台：<http://localhost:3000/dashboard>
- API Keys：<http://localhost:3000/dashboard/api-keys>
- 请求日志：<http://localhost:3000/dashboard/logs>
- 价格：<http://localhost:3000/pricing>
- 文档：<http://localhost:3000/docs>
- 管理后台：<http://localhost:3000/admin>

## 本地验证

在提交或部署前建议执行完整验证：

```bash
npm install
npm run prisma:generate
npm run lint
npm run typecheck
npm run build
```

其中 `npm run typecheck` 会依次检查 `packages/shared`、`apps/api` 和 `apps/web`。`npm run build` 会先构建共享类型包，再构建 NestJS API 和 Next.js Web。

## API 测试流程

### 注册

```bash
curl -X POST http://localhost:4000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Demo Team","email":"demo@example.com","password":"Demo123456"}'
```

### 登录并获取 JWT

```bash
JWT=$(curl -s -X POST http://localhost:4000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"demo@example.com","password":"Demo123456"}' | node -pe 'JSON.parse(fs.readFileSync(0,"utf8")).jwt.accessToken')
```

### 创建 API Key

```bash
API_KEY=$(curl -s -X POST http://localhost:4000/api/api-keys \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $JWT" \
  -d '{"name":"Local Test"}' | node -pe 'JSON.parse(fs.readFileSync(0,"utf8")).key')
```

明文 API Key 只在创建时返回一次，数据库只保存 SHA-256 hash。

### 测试 `/v1/models`

```bash
curl http://localhost:4000/v1/models \
  -H "Authorization: Bearer $API_KEY"
```

### 测试真实转发 `/v1/chat/completions`

Phase 3 的 Chat Completions 会转发到 `{provider.baseUrl}/v1/chat/completions`。默认 seed 会创建一个 OpenAI-compatible Provider，并把 `gpt-4o-mini` 绑定到上游 `gpt-4o-mini`。

1. 在 `.env` 中设置真实上游 Key（不要提交 `.env`）：

```bash
OPENAI_API_KEY=sk-...
```

2. 执行 migrate + seed，让 Provider 和 ModelChannel 写入数据库：

```bash
npm run prisma:generate
npm run prisma:migrate
npm run prisma:seed
```

3. 注册用户、登录并创建平台 API Key：

```bash
curl -X POST http://localhost:4000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Demo Team","email":"demo@example.com","password":"Demo123456"}'

JWT=$(curl -s -X POST http://localhost:4000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"demo@example.com","password":"Demo123456"}' | node -pe 'JSON.parse(fs.readFileSync(0,"utf8")).jwt.accessToken')

API_KEY=$(curl -s -X POST http://localhost:4000/api/api-keys \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $JWT" \
  -d '{"name":"Local Real Upstream Test"}' | node -pe 'JSON.parse(fs.readFileSync(0,"utf8")).key')
```

Seed 创建的管理员已有余额；新注册用户如果余额为 0，需要先在数据库或管理脚本中给该用户充值/调整余额，否则网关会返回 `insufficient_balance`。本项目当前不实现真实支付。示例 SQL：

```bash
docker compose exec postgres psql -U ai_gateway -d ai_api_gateway \
  -c "UPDATE \"User\" SET balance = 10 WHERE email = 'demo@example.com';"
```

4. 使用平台 API Key 调用 OpenAI-compatible 网关：

```bash
curl http://localhost:4000/v1/chat/completions \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $API_KEY" \
  -d '{"model":"gpt-4o-mini","messages":[{"role":"user","content":"Hello from AI API Gateway"}],"temperature":0.2}'
```

`stream: true` 在本阶段会返回 OpenAI-compatible `stream_not_supported` 错误，后续阶段再实现流式转发。

### 测试无效 API Key

```bash
curl http://localhost:4000/v1/models \
  -H "Authorization: Bearer sk-live-invalid"
```

无效 Key 会返回 OpenAI 兼容错误格式：

```json
{
  "error": {
    "message": "Invalid or disabled API key.",
    "type": "invalid_request_error",
    "param": null,
    "code": "invalid_api_key"
  }
}
```

## Docker 启动

Docker Compose 会读取本地 `.env`（请先执行 `cp .env.example .env`），并为 API 容器注入数据库、Redis、JWT 等必要变量。

启动全部服务：

```bash
docker compose --env-file .env up --build
```

仅启动 PostgreSQL 和 Redis：

```bash
docker compose --env-file .env up -d postgres redis
```

## 已完成能力（Phase 2 - Phase 4）

- Prisma 数据模型、索引与 seed 初始化
- 用户注册、登录、JWT access token、当前用户接口
- API Key 创建、列表、启用/禁用、删除；明文只返回一次，数据库只保存 hash
- Billing 余额与流水查询，保留手动充值结构
- 数据库模型列表与详情接口
- OpenAI 兼容 `/v1/models` 与 `/v1/chat/completions` API Key 校验、mock response 与 RequestLog 写入
- 前端登录/注册、dashboard、API Key 页面、pricing 页面连接真实接口

## 暂不实现

- 不实现真实支付
- 不接入真实支付渠道；网关请求仍按 token 成本扣减站内余额并记录消费流水

## Phase 4 管理后台配置

Phase 4 增加了管理员后台。所有 `/api/admin/*` 接口都要求 JWT，并仅允许 `ADMIN` 或 `SUPER_ADMIN` 角色访问。Provider API Key 使用 `PROVIDER_SECRET_KEY`（未设置时回退至 `JWT_SECRET`）加密保存，后台仅展示脱敏值。生产环境请在本地 `.env` 中配置随机长密钥，不要提交 `.env`。

### 创建管理员用户

Seed 会创建本地管理员 `admin@example.com` / `Admin123456`。生产环境请立即修改密码。也可以注册用户后，通过数据库授予管理员角色：

```bash
docker compose exec postgres psql -U ai_gateway -d ai_api_gateway \
  -c "UPDATE \"User\" SET role = 'ADMIN' WHERE email = 'your-admin@example.com';"
```

`User.role` 支持 `USER`、`ADMIN` 和 `SUPER_ADMIN`。

### 登录后台并配置网关

1. 启动 API 与 Web，访问 `http://localhost:3000/sign-in`，使用管理员账号登录。
2. 访问 `http://localhost:3000/admin/providers`，新增 Provider，填写名称、上游 Base URL 和真实 API Key。Key 保存后仅显示脱敏值；编辑时 Key 留空不会覆盖原值。
3. 访问 `http://localhost:3000/admin/models`，新增模型。`slug` 是网关调用时的模型名，输入和输出价格均按每 1M tokens 填写。
4. 访问 `http://localhost:3000/admin/channels`，选择模型与 Provider，填写上游模型名并保存。网关会按 `priority` 升序选择第一个 `ACTIVE` channel。

### 使用后台配置的 Channel 测试 Chat Completions

先按上文登录并创建平台 API Key，然后调用：

```bash
curl http://localhost:4000/v1/chat/completions \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $API_KEY" \
  -d '{"model":"your-model-slug","messages":[{"role":"user","content":"Hello from the admin-configured channel"}]}'
```

确保该模型、Provider 和 Channel 均为 `ACTIVE`，且用户余额大于 0。本阶段仍只选择第一个可用渠道，不实现多渠道 fallback。

## Phase 5 最小运营闭环端到端测试

Phase 5 增加管理员用户管理、人工余额调整、全站请求日志、全站余额流水，以及用户侧真实日志和流水页面。以下流程不接入真实支付；测试充值通过管理员 API 完成。

### 1. 初始化数据库并启动服务

```bash
cp .env.example .env
npm install
npm run prisma:generate
npm run prisma:migrate
npm run prisma:seed
npm run dev:api
# 另一个终端
npm run dev:web
```

### 2. 管理员登录并配置 Provider、Model 和 Channel

```bash
ADMIN_JWT=$(curl -s -X POST http://localhost:4000/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"admin@example.com","password":"Admin123456"}' | node -pe 'JSON.parse(fs.readFileSync(0,"utf8")).jwt.accessToken')
```

也可以访问 `http://localhost:3000/sign-in` 登录，然后依次打开：

1. `http://localhost:3000/admin/providers`：新增 Provider。填写 OpenAI-compatible Base URL 和本地测试 Key；Key 保存后只显示脱敏值。
2. `http://localhost:3000/admin/models`：新增模型，记录其 slug，例如 `local-chat`。
3. `http://localhost:3000/admin/channels`：将模型绑定到 Provider，填写上游模型名。

### 3. 注册普通用户并由管理员充值

```bash
curl -X POST http://localhost:4000/api/auth/register \
  -H 'Content-Type: application/json' \
  -d '{"name":"Phase 5 User","email":"phase5@example.com","password":"Demo123456"}'

USER_JWT=$(curl -s -X POST http://localhost:4000/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"phase5@example.com","password":"Demo123456"}' | node -pe 'JSON.parse(fs.readFileSync(0,"utf8")).jwt.accessToken')

USER_ID=$(curl -s 'http://localhost:4000/api/admin/users?email=phase5@example.com' \
  -H "Authorization: Bearer $ADMIN_JWT" | node -pe 'JSON.parse(fs.readFileSync(0,"utf8")).items[0].id')

curl -X POST "http://localhost:4000/api/admin/users/$USER_ID/balance-adjustments" \
  -H 'Content-Type: application/json' \
  -H "Authorization: Bearer $ADMIN_JWT" \
  -d '{"amount":"10.000000","type":"RECHARGE","description":"Phase 5 manual recharge"}'
```

后台页面也可以在 `http://localhost:3000/admin/users` 搜索用户并点击“调整余额”。

### 4. 创建平台 API Key 并调用网关

```bash
API_KEY=$(curl -s -X POST http://localhost:4000/api/api-keys \
  -H 'Content-Type: application/json' \
  -H "Authorization: Bearer $USER_JWT" \
  -d '{"name":"Phase 5 E2E"}' | node -pe 'JSON.parse(fs.readFileSync(0,"utf8")).key')

curl http://localhost:4000/v1/chat/completions \
  -H 'Content-Type: application/json' \
  -H "Authorization: Bearer $API_KEY" \
  -d '{"model":"local-chat","messages":[{"role":"user","content":"Hello from Phase 5"}]}'
```

将 `local-chat` 替换为后台创建的模型 slug。项目仍不支持 `stream: true`。

### 5. 查看日志和余额流水

```bash
curl 'http://localhost:4000/api/logs?page=1&pageSize=20' \
  -H "Authorization: Bearer $USER_JWT"

curl 'http://localhost:4000/api/billing/transactions?page=1&pageSize=20' \
  -H "Authorization: Bearer $USER_JWT"

curl 'http://localhost:4000/api/admin/request-logs?page=1&pageSize=20' \
  -H "Authorization: Bearer $ADMIN_JWT"

curl 'http://localhost:4000/api/admin/balance-transactions?page=1&pageSize=20' \
  -H "Authorization: Bearer $ADMIN_JWT"
```

浏览器页面：

- 用户控制台：`http://localhost:3000/dashboard`
- 用户请求日志：`http://localhost:3000/dashboard/logs`
- 用户余额流水：`http://localhost:3000/dashboard/billing`
- 后台用户管理：`http://localhost:3000/admin/users`
- 后台请求日志：`http://localhost:3000/admin/logs`
- 后台余额流水：`http://localhost:3000/admin/billing`

用户侧 `/api/logs` 和 `/api/billing/transactions` 从 JWT 中读取当前用户 ID，不接受用于越权查询其他用户的 `userId`。所有 `/api/admin/*` 接口都要求 JWT 和管理员角色。
