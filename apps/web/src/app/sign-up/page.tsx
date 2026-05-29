import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { SiteShell } from '@/components/site-shell';

export default function SignUpPage() {
  return <SiteShell><div className="mx-auto flex min-h-[calc(100vh-80px)] max-w-md items-center px-4"><Card className="w-full"><CardHeader><CardTitle>创建账号</CardTitle></CardHeader><CardContent className="space-y-4"><input className="w-full rounded-lg border border-white/10 bg-slate-950 px-4 py-3" placeholder="团队名称" /><input className="w-full rounded-lg border border-white/10 bg-slate-950 px-4 py-3" placeholder="邮箱" /><input className="w-full rounded-lg border border-white/10 bg-slate-950 px-4 py-3" placeholder="密码" type="password" /><Button className="w-full">注册并进入控制台</Button><p className="text-center text-sm text-slate-400">已有账号？ <Link className="text-cyan-300" href="/sign-in">登录</Link></p></CardContent></Card></div></SiteShell>;
}
