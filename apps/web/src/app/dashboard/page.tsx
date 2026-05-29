'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { KeyRound } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { MetricCard } from '@/components/metric-card';
import { SiteShell } from '@/components/site-shell';
import { apiFetch } from '@/lib/api';
import { logs } from '@/lib/mock-data';

interface MeResponse { user: { email: string; name: string | null; status: string } }
interface BalanceResponse { balance: string; currency: string }

export default function DashboardPage() {
  const [me, setMe] = useState<MeResponse | null>(null);
  const [balance, setBalance] = useState<BalanceResponse | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([apiFetch<MeResponse>('/api/auth/me'), apiFetch<BalanceResponse>('/api/billing/balance')])
      .then(([user, balanceData]) => { setMe(user); setBalance(balanceData); })
      .catch((err) => setError(err instanceof Error ? err.message : '加载失败，请先登录'));
  }, []);

  return <SiteShell>
<section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
<div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-center">
<div>
<h1 className="text-3xl font-semibold">用户控制台
</h1>
<p className="mt-2 text-slate-400">{me ? `${me.user.name ?? me.user.email} · ${me.user.status}` : '余额、请求、消费与 API Key 快捷管理。'}
</p>{error ? <p className="mt-2 text-sm text-red-300">{error}
</p> : null}
</div>
<Button asChild>
<Link href="/dashboard/api-keys">
<KeyRound className="mr-2 h-4 w-4" />API Key 快捷入口
</Link>

</Button>

</div>
<div className="grid gap-4 md:grid-cols-4">
<MetricCard title="当前余额" value={`¥ ${Number(balance?.balance ?? 0).toFixed(2)}`} description="来自 Billing 余额接口" />
<MetricCard title="今日请求数" value="--" description="请求日志统计后续阶段完善" />
<MetricCard title="今日消费" value="¥ 0.00" description="Phase 2 暂不真实扣费" />
<MetricCard title="成功率" value="--" description="近 24 小时统计后续完善" />

</div>
<Card className="mt-8">
<CardHeader>
<CardTitle>最近请求日志
</CardTitle>

</CardHeader>
<CardContent className="overflow-x-auto">
<table className="w-full text-left text-sm">
<thead className="text-slate-400">
<tr>
<th className="p-3">时间
</th>
<th>模型
</th>
<th>状态
</th>
<th>费用
</th>
<th>延迟
</th>

</tr>

</thead>
<tbody>{logs.map((log) => <tr key={log.id} className="border-t border-white/10">
<td className="p-3">{log.createdAt}
</td>
<td>{log.model}
</td>
<td className={log.status === 'success' ? 'text-emerald-300' : 'text-red-300'}>{log.status}
</td>
<td>¥{log.cost}
</td>
<td>{log.latencyMs}ms
</td>

</tr>)}
</tbody>

</table>

</CardContent>

</Card>

</section>

</SiteShell>;
}
