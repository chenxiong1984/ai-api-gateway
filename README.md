# AI API Gateway

AI API Gateway 是一个 Web SaaS 版 AI API 聚合网关平台骨架，目标是为团队提供统一模型接入、API Key 管理、价格展示、请求日志、余额计量和管理后台能力。

> Phase 1 仅实现项目骨架、官网、用户控制台、后台入口、Prisma 数据结构、Docker 配置和 OpenAI 兼容 mock API；暂不实现真实扣费、真实充值和真实 API 转发。

## 技术栈

- Monorepo: npm workspaces
- Frontend: Next.js App Router + TypeScript + Tailwind CSS + shadcn/ui 风格组件
- Backend: NestJS + TypeScript
- Database: Prisma + PostgreSQL
- Cache/Queue Ready: Redis
- Deploy: Docker Compose

## 项目结构

```txt
apps/web           Next.js 前端应用
apps/api           NestJS 后端应用
packages/shared    前后端共享类型
prisma             Prisma schema
docker             PostgreSQL / Redis 配置
docker-compose.yml 本地容器编排
```

## 本地启动

### 1. 安装依赖

```bash
npm install
```

### 2. 准备环境变量

```bash
cp .env.example .env
```

### 3. 启动 PostgreSQL 和 Redis

如果只需要基础设施：

```bash
docker compose up -d postgres redis
```

### 4. 初始化 Prisma

```bash
npm run prisma:generate
npm run prisma:migrate
```

### 5. 启动前端

```bash
npm run dev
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

### 6. 启动后端

```bash
npm run dev:api
```

后端默认地址：<http://localhost:4000>

Mock API：

```bash
curl http://localhost:4000/v1/models
```

```bash
curl http://localhost:4000/v1/chat/completions \
  -H "Content-Type: application/json" \
  -d '{"model":"nova-chat-lite","messages":[{"role":"user","content":"Hello"}]}'
```

## Docker 启动

启动全部服务：

```bash
docker compose --env-file .env.example up --build
```

仅启动 PostgreSQL 和 Redis：

```bash
docker compose --env-file .env.example up -d postgres redis
```

## Phase 1 已完成能力

- 深色科技风官网与 CTA
- 登录/注册页面 UI
- 用户控制台 mock 指标和最近请求日志
- API Key mock 列表与操作按钮 UI
- 请求日志 mock 表格
- 模型价格列表与模型详情页
- API 文档页
- 管理后台入口页
- NestJS 模块占位：Auth、Users、ApiKeys、Models、Providers、Gateway、Billing、Logs、Admin
- `/v1/models` OpenAI 风格模型列表 mock
- `/v1/chat/completions` OpenAI Chat Completions 兼容 mock response
- Prisma 数据模型：User、UserGroup、ApiKey、Provider、AiModel、ModelChannel、RequestLog、BalanceTransaction、Payment、AdminOperationLog、SystemSetting
