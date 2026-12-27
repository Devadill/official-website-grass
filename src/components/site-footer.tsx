import Link from 'next/link';
import { Icon } from '@/components/icons';
import type { Settings } from '@/lib/data';

export function SiteFooter({ settings }: { settings: Pick<Settings, 'social_instagram' | 'social_facebook' | 'social_youtube'> }) {
  const socials = [
    { name: 'Instagram' as const, href: settings.social_instagram, icon: 'instagram' as const },
    { name: 'Facebook' as const, href: settings.social_facebook, icon: 'facebook' as const },
    { name: 'YouTube' as const, href: settings.social_youtube, icon: 'youtube' as const },
  ].filter((social) => social.href);

  return (
    <footer className="mt-auto border-t border-line bg-surface">
      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-8 sm:grid-cols-[1fr_auto] sm:items-center sm:px-6 lg:px-8">
        <div>
          <p className="font-display text-sm font-bold text-ink">PMR Wira SMK Negeri 2 Banyumas</p>
          <p className="mt-1 text-xs text-muted">Berbakti, berkarya, dan melayani sesama.</p>
          <p className="mt-4 text-xs text-muted">© 2016 - {new Date().getFullYear()}. All Right Reserved.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {socials.length ? socials.map((social) => (
            <a
              key={social.name}
              href={social.href}
              target="_blank"
              rel="noopener noreferrer nofollow"
              aria-label={`PMR Wira di ${social.name}`}
              title={social.name}
              className="grid h-10 w-10 place-items-center rounded-xl border border-line bg-white text-primary transition hover:-translate-y-0.5 hover:border-primary hover:bg-primary-soft"
            >
              <Icon name={social.icon} className="h-5 w-5" />
            </a>
          )) : (
            <span className="text-xs text-muted">Tautan sosial belum ditambahkan.</span>
          )}
          <Link href="/privasi" className="ml-2 text-xs font-semibold text-muted hover:text-primary">
            Kebijakan Privasi
          </Link>
        </div>
      </div>
    </footer>
  );
}
