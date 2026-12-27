import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';
import { RouteChrome } from '@/components/route-chrome';
import { PageViewTracker } from '@/components/page-view-tracker';
import { ServiceWorkerRegistration } from '@/components/service-worker-registration';
import { getSettings } from '@/lib/data';
import { getSiteBaseUrl } from '@/lib/site-url';
import '@fontsource-variable/inter';
import '@fontsource-variable/plus-jakarta-sans';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL(getSiteBaseUrl()),
  title: {
    default: 'PMR Wira SMK Negeri 2 Banyumas',
    template: '%s | PMR Wira SMKN 2 Banyumas',
  },
  description: 'Situs resmi PMR Wira SMK Negeri 2 Banyumas',
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const settings = await getSettings();

  return (
    <html lang="id">
      <body className="flex min-h-screen flex-col">
        <PageViewTracker />
        <ServiceWorkerRegistration />
        <a href="#konten" className="skip-link">
          Lewati ke konten utama
        </a>
        <RouteChrome header={<SiteHeader />} footer={<SiteFooter settings={settings} />}>
          <main id="konten" className="flex-1">
            {children}
          </main>
        </RouteChrome>
      </body>
    </html>
  );
}
