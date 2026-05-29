import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { SiteShell } from '@/components/site-shell';
import { models } from '@/lib/mock-data';

export default function ModelDetailPage({ params }: { params: { model: string } }) {
  const model = models.find((item) => item.id === params.model);
  if (!model) notFound();
  return <SiteShell><section className="mx-auto max-w-4xl px-4 py-14"><Button asChild variant="ghost"><Link href="/pricing">← 返回价格</Link></Button><Card className="mt-6"><CardHeader><CardTitle className="text-3xl">{model.name}</CardTitle></CardHeader><CardContent className="space-y-6 text-slate-300"><p>{model.description}</p><div className="grid gap-4 md:grid-cols-2"><div className="rounded-xl bg-white/5 p-4">供应商：{model.provider}</div><div className="rounded-xl bg-white/5 p-4">上下文：{model.contextLength.toLocaleString()}</div><div className="rounded-xl bg-white/5 p-4">输入价格：¥{model.inputPricePerMillion}/1M tokens</div><div className="rounded-xl bg-white/5 p-4">输出价格：¥{model.outputPricePerMillion}/1M tokens</div></div><div>{model.capabilities.map((cap) => <span key={cap} className="mr-2 inline-flex rounded-full bg-cyan-300/10 px-3 py-1 text-sm text-cyan-100">{cap}</span>)}</div></CardContent></Card></section></SiteShell>;
}
