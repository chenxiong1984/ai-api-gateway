import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { SiteShell } from '@/components/site-shell';
import { apiKeys } from '@/lib/mock-data';

export default function ApiKeysPage() {
  return <SiteShell><section className="mx-auto max-w-6xl px-4 py-10"><div className="mb-8 flex items-center justify-between"><div><h1 className="text-3xl font-semibold">API Keys</h1><p className="mt-2 text-slate-400">Phase 1 模拟列表与操作按钮。</p></div><Button>创建 API Key</Button></div><Card><CardContent className="overflow-x-auto p-6"><table className="w-full text-left text-sm"><thead className="text-slate-400"><tr><th className="p-3">名称</th><th>Key 前缀</th><th>状态</th><th>创建时间</th><th>最后使用</th><th>操作</th></tr></thead><tbody>{apiKeys.map((key) => <tr key={key.id} className="border-t border-white/10"><td className="p-3">{key.name}</td><td>{key.prefix}••••</td><td>{key.status}</td><td>{key.createdAt}</td><td>{key.lastUsedAt}</td><td className="space-x-2"><Button size="sm" variant="secondary">启用</Button><Button size="sm" variant="secondary">禁用</Button><Button size="sm" variant="destructive">删除</Button></td></tr>)}</tbody></table></CardContent></Card></section></SiteShell>;
}
