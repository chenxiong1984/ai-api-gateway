import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { SiteShell } from '@/components/site-shell';
import { API_BASE_URL } from '@/lib/api';

interface ModelPrice { id: string; name: string; provider: string; inputPricePerMillion: number; outputPricePerMillion: number; contextLength: number; capabilities: string[]; description: string | null }

async function getModels(): Promise<ModelPrice[]> {
  const response = await fetch(`${API_BASE_URL}/api/models`, { cache: 'no-store' });
  if (!response.ok) return [];
  return response.json();
}

export default async function PricingPage() {
  const models = await getModels();
  return <SiteShell>
<section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
<div className="mb-10">
<h1 className="text-4xl font-semibold">模型价格
</h1>
<p className="mt-3 text-slate-400">统一展示模型、供应商、输入/输出价格、上下文长度与能力标签。
</p>

</div>
<div className="grid gap-4">{models.map((model) => <Card key={model.id}>
<CardContent className="grid gap-4 p-6 md:grid-cols-[1.2fr_.8fr_.8fr_.8fr_1fr_auto] md:items-center">
<div>
<h2 className="font-semibold text-white">{model.name}
</h2>
<p className="text-sm text-slate-400">{model.provider}
</p>

</div>
<p>输入 ¥{model.inputPricePerMillion}/1M
</p>
<p>输出 ¥{model.outputPricePerMillion}/1M
</p>
<p>{model.contextLength.toLocaleString()} ctx
</p>
<div>{model.capabilities.map((cap) => <span key={cap} className="mr-2 inline-flex rounded-full bg-cyan-300/10 px-2 py-1 text-xs text-cyan-100">{cap}
</span>)}
</div>
<Button asChild variant="secondary" size="sm">
<Link href={`/pricing/${model.id}`}>详情
</Link>

</Button>

</CardContent>

</Card>)}
</div>

</section>

</SiteShell>;
}
