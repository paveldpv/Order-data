'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import { Spin } from 'antd';
import { useAuthStore } from '@/store/auth';

const TABS = [
  { href: '/outgoing', label: 'Счета на оплату', tooltip: 'Исходящие счета', cls: 'tab-outgoing' },
  { href: '/incoming', label: 'Счета для оплаты', tooltip: 'Входящие счета', cls: 'tab-incoming' },
  { href: '/options', label: 'Опции', tooltip: 'Опции', cls: 'tab-options' },
];

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const user = useAuthStore((s) => s.user);
  const [ready, setReady] = useState(false);

  // F5 = разлогин: если стора пуст — на логин
  useEffect(() => {
    if (!user) {
      router.replace('/login');
    } else {
      setReady(true);
    }
  }, [user, router]);

  if (!ready) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', paddingTop: 100 }}>
        <Spin size="large" />
      </div>
    );
  }

  return (
    <div>
      <nav className="tabs-bar">
        {TABS.map((t) => (
          <Link key={t.href} href={t.href} title={t.tooltip}
            className={`tab-btn ${t.cls} ${pathname?.startsWith(t.href) ? 'active' : ''}`}>
            {t.label}
          </Link>
        ))}
        <div style={{ marginLeft: 'auto', alignSelf: 'center', padding: '0 12px', color: '#888' }}>
          {user}
        </div>
      </nav>
      <main>{children}</main>
    </div>
  );
}