'use client';
import { useEffect, useState } from 'react';
import { adminApi } from '@/lib/api';

export function AdminAccess({ children }: { children: React.ReactNode }) {
  const [allowed, setAllowed] = useState<boolean | null>(null);
  useEffect(() => { adminApi.me().then(({ user }) => setAllowed(user.role === 'ADMIN' || user.role === 'SUPER_ADMIN')).catch(() => setAllowed(false)); }, []);
  if (allowed === null) return <p className="mx-auto max-w-7xl px-4 py-14 text-slate-400">Checking admin access...</p>;
  if (!allowed) return <section className="mx-auto max-w-7xl px-4 py-14"><h1 className="text-3xl font-semibold">Admin access required</h1><p className="mt-3 text-slate-400">Please sign in with an administrator account.</p></section>;
  return <>{children}</>;
}
