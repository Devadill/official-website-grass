'use client';

import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';

export function RouteChrome({
  header,
  footer,
  children,
}: {
  header: ReactNode;
  footer: ReactNode;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const isAdminRoute = pathname?.startsWith('/admin') ?? false;

  return (
    <>
      {!isAdminRoute && header}
      {children}
      {!isAdminRoute && footer}
    </>
  );
}
