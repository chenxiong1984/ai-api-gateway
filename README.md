# AI API Gateway

AI API Gateway 是一个 Web SaaS 版 AI API 聚合网关平台骨架，目标是为团队提供统一模型接入、API Key 管理、价格展示、请求日志、余额计量和管理后台能力。

> Phase 2 已将 Phase 1 的 mock 架构升级为可运行的基础 SaaS 后端：Prisma/PostgreSQL、用户注册登录、JWT、API Key 管理、余额查询、模型查询，以及 OpenAI 兼容 mock 网关。当前仍不接真实 OpenAI/Claude/DeepSeek 上游 API，也不实现真实支付。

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
- 示例 Provider 与模型通道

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

### 测试 `/v1/chat/completions`

```bash
curl http://localhost:4000/v1/chat/completions \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $API_KEY" \
  -d '{"model":"gpt-4o-mini","messages":[{"role":"user","content":"Hello"}]}'
```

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

## Phase 2 已完成能力

- Prisma 数据模型、索引与 seed 初始化
- 用户注册、登录、JWT access token、当前用户接口
- API Key 创建、列表、启用/禁用、删除；明文只返回一次，数据库只保存 hash
- Billing 余额与流水查询，保留手动充值结构
- 数据库模型列表与详情接口
- OpenAI 兼容 `/v1/models` 与 `/v1/chat/completions` API Key 校验、mock response 与 RequestLog 写入
- 前端登录/注册、dashboard、API Key 页面、pricing 页面连接真实接口

## 暂不实现

- 不接真实上游 AI API
- 不实现真实支付
- 不做真实扣费
