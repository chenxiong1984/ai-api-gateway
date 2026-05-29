import Link from 'next/link';
import { Button } from '@/components/ui/button';

const nav = [
  { href: '/pricing', label: '价格' },
  { href: '/docs', label: '文档' },
  { href: '/dashboard', label: '控制台' },
  { href: '/admin', label: '后台' }
];

export function SiteShell({ children }: { children: React.ReactNode }) {
  return (
    <main className="grid-glow min-h-screen overflow-hidden bg-slate-950 text-slate-100">
      <header className="sticky top-0 z-50 border-b border-white/10 bg-slate-950/75 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-3 font-semibold tracking-tight">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-400 text-slate-950 shadow-lg shadow-cyan-400/30">AI</span>
            <span>API Gateway</span>
          </Link>
          <nav className="hidden items-center gap-6 text-sm text-slate-300 md:flex">
            {nav.map((item) => <Link key={item.href} href={item.href} className="hover:text-cyan-200">{item.label}</Link>)}
          </nav>
          <div className="flex items-center gap-2">
            <Button asChild variant="ghost" size="sm"><Link href="/sign-in">登录</Link></Button>
            <Button asChild size="sm"><Link href="/sign-up">立即开始</Link></Button>
          </div>
        </div>
      </header>
      {children}
    </main>
  );
}
