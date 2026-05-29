'use client';

import { FormEvent, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { SiteShell } from '@/components/site-shell';
import { API_BASE_URL, setToken } from '@/lib/api';

export default function SignInPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError('');
    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message ?? '登录失败');
      setToken(data.jwt.accessToken);
      router.push('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : '登录失败');
    } finally {
      setLoading(false);
    }
  }

  return <SiteShell>
<div className="mx-auto flex min-h-[calc(100vh-80px)] max-w-md items-center px-4">
<Card className="w-full">
<CardHeader>
<CardTitle>登录控制台
</CardTitle>

</CardHeader>
<CardContent>
<form className="space-y-4" onSubmit={submit}>
<input className="w-full rounded-lg border border-white/10 bg-slate-950 px-4 py-3" placeholder="邮箱" value={email} onChange={(event) => setEmail(event.target.value)} />
<input className="w-full rounded-lg border border-white/10 bg-slate-950 px-4 py-3" placeholder="密码" type="password" value={password} onChange={(event) => setPassword(event.target.value)} />{error ? <p className="text-sm text-red-300">{error}
</p> : null}<Button className="w-full" disabled={loading}>{loading ? '登录中...' : '登录'}
</Button>
<p className="text-center text-sm text-slate-400">还没有账号？ <Link className="text-cyan-300" href="/sign-up">注册
</Link>

</p>

</form>

</CardContent>

</Card>

</div>

</SiteShell>;
}
