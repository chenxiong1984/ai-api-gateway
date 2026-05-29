import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'AI API Gateway',
  description: '面向团队和开发者的 AI API 聚合网关平台'
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-CN" className="dark">
      <body>{children}</body>
    </html>
  );
}
