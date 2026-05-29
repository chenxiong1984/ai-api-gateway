import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { SiteShell } from '@/components/site-shell';

export default function DocsPage() {
  return <SiteShell><section className="mx-auto max-w-5xl px-4 py-14"><h1 className="text-4xl font-semibold">API 文档</h1><p className="mt-3 text-slate-400">Phase 1 提供 OpenAI 兼容 mock API，方便前端和客户端先行联调。</p><div className="mt-8 grid gap-6"><Card><CardHeader><CardTitle>GET /v1/models</CardTitle></CardHeader><CardContent><pre className="overflow-x-auto rounded-xl bg-black/50 p-4 text-sm text-cyan-100">curl http://localhost:4000/v1/models</pre></CardContent></Card><Card><CardHeader><CardTitle>POST /v1/chat/completions</CardTitle></CardHeader><CardContent><pre className="overflow-x-auto rounded-xl bg-black/50 p-4 text-sm text-cyan-100">{`curl http://localhost:4000/v1/chat/completions \\\n  -H "Content-Type: application/json" \\\n  -d '{"model":"nova-chat-lite","messages":[{"role":"user","content":"Hello"}]}'`}</pre></CardContent></Card></div></section></SiteShell>;
}
