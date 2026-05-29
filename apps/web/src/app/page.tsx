import Link from 'next/link';
import { ArrowRight, Check, Cpu, Gauge, Shield, type LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { SiteShell } from '@/components/site-shell';
import { models } from '@/lib/mock-data';

const features: Array<{ title: string; description: string; icon: LucideIcon }> = [
  { title: 'API 网关', description: '统一入口兼容 OpenAI Chat Completions 请求结构。', icon: Cpu },
  { title: '成本优化', description: '模型价格透明，便于按团队、场景规划预算。', icon: Gauge },
  { title: '安全管控', description: 'API Key、用户组、后台审计结构已预留。', icon: Shield }
];

export default function HomePage() {
  return (
    <SiteShell>
      <section className="mx-auto grid max-w-7xl gap-12 px-4 py-20 sm:px-6 lg:grid-cols-[1.05fr_.95fr] lg:px-8 lg:py-28">
        <div className="flex flex-col justify-center">
          <div className="mb-6 w-fit rounded-full border border-cyan-300/20 bg-cyan-300/10 px-4 py-2 text-sm text-cyan-100">Phase 1 · OpenAI 兼容网关骨架</div>
          <h1 className="text-5xl font-semibold tracking-tight text-white sm:text-7xl">统一接入多模型，构建你的 AI API 运营中枢</h1>
          <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-300">为开发者和团队提供统一鉴权、模型价格、请求日志、余额计量和管理后台的 SaaS 网关底座。第一阶段专注产品骨架、页面 UI 与 mock API。</p>
          <div className="mt-10 flex flex-col gap-3 sm:flex-row">
            <Button asChild size="lg"><Link href="/sign-up">立即开始 <ArrowRight className="ml-2 h-4 w-4" /></Link></Button>
            <Button asChild size="lg" variant="secondary"><Link href="/pricing">查看价格</Link></Button>
            <Button asChild size="lg" variant="ghost"><Link href="/docs">查看文档</Link></Button>
          </div>
        </div>
        <Card className="relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-cyan-400/10 to-violet-500/10" />
          <CardHeader className="relative"><CardTitle>实时网关概览</CardTitle></CardHeader>
          <CardContent className="relative space-y-4">
            {['请求路由', '统一鉴权', '日志计量', '价格策略'].map((item, idx) => (
              <div key={item} className="flex items-center justify-between rounded-xl border border-white/10 bg-slate-950/60 p-4">
                <span>{item}</span><span className="text-cyan-200">{idx === 0 ? 'Mock Ready' : 'Reserved'}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </section>
      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
        <div className="grid gap-4 md:grid-cols-3">
          {features.map(({ title, description, icon: Icon }) => (
            <Card key={title}><CardHeader><Icon className="mb-4 h-7 w-7 text-cyan-300" /><CardTitle>{title}</CardTitle></CardHeader><CardContent className="text-slate-400">{description}</CardContent></Card>
          ))}
        </div>
      </section>
      <section className="mx-auto max-w-7xl px-4 pb-24 sm:px-6 lg:px-8">
        <div className="mb-8 flex items-end justify-between"><div><h2 className="text-3xl font-semibold">支持模型展示</h2><p className="mt-2 text-slate-400">可扩展 Provider 与 Model Channel，先以模拟数据展示。</p></div><Button asChild variant="secondary"><Link href="/pricing">完整价格表</Link></Button></div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {models.map((model) => <Card key={model.id}><CardHeader><CardTitle>{model.name}</CardTitle></CardHeader><CardContent className="space-y-3 text-sm text-slate-300"><p>{model.description}</p><p className="text-cyan-200">{model.contextLength.toLocaleString()} context</p>{model.capabilities.map((cap) => <span key={cap} className="mr-2 inline-flex rounded-full bg-white/10 px-2 py-1 text-xs">{cap}</span>)}</CardContent></Card>)}
        </div>
      </section>
      <section className="mx-auto max-w-7xl px-4 pb-24 sm:px-6 lg:px-8">
        <Card><CardContent className="grid gap-6 p-8 md:grid-cols-2"><div><h2 className="text-3xl font-semibold">OpenAI 兼容说明</h2><p className="mt-3 text-slate-400">保留 `/v1/models` 与 `/v1/chat/completions`，客户端可沿用 OpenAI 风格请求格式。</p></div><div className="space-y-3 text-sm text-slate-300">{['替换 baseURL 即可接入网关', 'API Key 统一管理', 'Phase 1 返回 mock response，不做真实转发'].map((x) => <p key={x} className="flex items-center gap-2"><Check className="h-4 w-4 text-cyan-300" />{x}</p>)}</div></CardContent></Card>
      </section>
    </SiteShell>
  );
}
