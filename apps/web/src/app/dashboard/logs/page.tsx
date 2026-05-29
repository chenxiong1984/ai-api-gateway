import { Card, CardContent } from '@/components/ui/card';
import { SiteShell } from '@/components/site-shell';
import { logs } from '@/lib/mock-data';

export default function LogsPage() {
  return <SiteShell><section className="mx-auto max-w-7xl px-4 py-10"><h1 className="text-3xl font-semibold">请求日志</h1><p className="mt-2 text-slate-400">模拟日志表格，后续接入真实查询与筛选。</p><Card className="mt-8"><CardContent className="overflow-x-auto p-6"><table className="w-full text-left text-sm"><thead className="text-slate-400"><tr>{['时间','模型','状态','输入 tokens','输出 tokens','费用','延迟'].map((h) => <th key={h} className="p-3">{h}</th>)}</tr></thead><tbody>{logs.map((log) => <tr key={log.id} className="border-t border-white/10"><td className="p-3">{log.createdAt}</td><td>{log.model}</td><td>{log.status}</td><td>{log.inputTokens}</td><td>{log.outputTokens}</td><td>¥{log.cost}</td><td>{log.latencyMs}ms</td></tr>)}</tbody></table></CardContent></Card></section></SiteShell>;
}
