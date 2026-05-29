import Link from 'next/link';
import { Activity, CreditCard, Database, Server, Users } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { SiteShell } from '@/components/site-shell';

const entries = [
  { title: '用户管理入口', icon: Users },
  { title: '模型管理入口', icon: Database },
  { title: '供应商管理入口', icon: Server },
  { title: '请求日志入口', icon: Activity },
  { title: '充值管理入口', icon: CreditCard }
];

export default function AdminPage() {
  return <SiteShell><section className="mx-auto max-w-7xl px-4 py-14"><h1 className="text-4xl font-semibold">管理后台</h1><p className="mt-3 text-slate-400">后台能力占位，后续接入权限、配置和审计。</p><div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">{entries.map(({ title, icon: Icon }) => <Link key={title} href="#"><Card className="transition hover:border-cyan-300/40 hover:bg-white/[0.07]"><CardHeader><Icon className="mb-4 h-7 w-7 text-cyan-300" /><CardTitle>{title}</CardTitle></CardHeader><CardContent className="text-slate-400">进入 {title.replace('入口', '')} 模块（占位）。</CardContent></Card></Link>)}</div></section></SiteShell>;
}
