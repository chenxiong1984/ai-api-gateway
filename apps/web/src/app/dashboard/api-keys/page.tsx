'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { SiteShell } from '@/components/site-shell';
import { apiFetch } from '@/lib/api';

interface ApiKeyItem { id: string; name: string; prefix: string; status: 'ACTIVE' | 'DISABLED'; createdAt: string; lastUsedAt: string | null }

export default function ApiKeysPage() {
  const [keys, setKeys] = useState<ApiKeyItem[]>([]);
  const [name, setName] = useState('Default API Key');
  const [createdKey, setCreatedKey] = useState('');
  const [error, setError] = useState('');

  async function load() {
    try { setKeys(await apiFetch<ApiKeyItem[]>('/api/api-keys')); } catch (err) { setError(err instanceof Error ? err.message : '加载失败'); }
  }
  useEffect(() => { void load(); }, []);

  async function createKey() {
    setError('');
    try {
      const key = await apiFetch<ApiKeyItem & { key: string }>('/api/api-keys', { method: 'POST', body: JSON.stringify({ name }) });
      setCreatedKey(key.key);
      await load();
    } catch (err) { setError(err instanceof Error ? err.message : '创建失败'); }
  }

  async function setStatus(id: string, enabled: boolean) {
    await apiFetch<ApiKeyItem>(`/api/api-keys/${id}`, { method: 'PATCH', body: JSON.stringify({ enabled }) });
    await load();
  }

  async function remove(id: string) {
    await apiFetch(`/api/api-keys/${id}`, { method: 'DELETE' });
    await load();
  }

  return <SiteShell>
<section className="mx-auto max-w-6xl px-4 py-10">
<div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
<div>
<h1 className="text-3xl font-semibold">API Keys
</h1>
<p className="mt-2 text-slate-400">创建后仅展示一次明文 Key，数据库只保存 hash。
</p>

</div>
<div className="flex gap-2">
<input className="rounded-lg border border-white/10 bg-slate-950 px-4 py-2" value={name} onChange={(event) => setName(event.target.value)} />
<Button onClick={createKey}>创建 API Key
</Button>

</div>

</div>{createdKey ? <div className="mb-4 rounded-xl border border-emerald-400/30 bg-emerald-400/10 p-4 text-sm text-emerald-100">请立即复制：<code className="break-all">{createdKey}
</code>

</div> : null}{error ? <p className="mb-4 text-sm text-red-300">{error}
</p> : null}<Card>
<CardContent className="overflow-x-auto p-6">
<table className="w-full text-left text-sm">
<thead className="text-slate-400">
<tr>
<th className="p-3">名称
</th>
<th>Key 前缀
</th>
<th>状态
</th>
<th>创建时间
</th>
<th>最后使用
</th>
<th>操作
</th>

</tr>

</thead>
<tbody>{keys.map((key) => <tr key={key.id} className="border-t border-white/10">
<td className="p-3">{key.name}
</td>
<td>{key.prefix}
</td>
<td>{key.status === 'ACTIVE' ? '启用' : '禁用'}
</td>
<td>{new Date(key.createdAt).toLocaleString()}
</td>
<td>{key.lastUsedAt ? new Date(key.lastUsedAt).toLocaleString() : '-'}
</td>
<td className="space-x-2">
<Button size="sm" variant="secondary" onClick={() => setStatus(key.id, true)}>启用
</Button>
<Button size="sm" variant="secondary" onClick={() => setStatus(key.id, false)}>禁用
</Button>
<Button size="sm" variant="destructive" onClick={() => remove(key.id)}>删除
</Button>

</td>

</tr>)}
</tbody>

</table>

</CardContent>

</Card>

</section>

</SiteShell>;
}
