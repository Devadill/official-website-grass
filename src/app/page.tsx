import Link from 'next/link';
import { Hero, Section, ArticleCard, Empty } from '@/components/ui';
import { Icon, type IconName } from '@/components/icons';
import { getSettings, getLatestArticles, homeCounts, listMembers } from '@/lib/data';
import { safeImageSrc } from '@/lib/urls';
import { HomeSlideshow } from './home-slideshow';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const [settings, articles, counts, members] = await Promise.all([
    getSettings(),
    getLatestArticles(3),
    homeCounts(),
    listMembers(),
  ]);
  const gallery = settings.home_gallery;
  return (
    <>
      <Hero
        eyebrow="Palang Merah Remaja"
        title={settings.site_title}
        text={settings.site_description || 'Berbakti, berkarya, dan melayani sesama bersama PMR Wira SMK Negeri 2 Banyumas.'}
        media={settings.home_slideshow.length ? <HomeSlideshow images={settings.home_slideshow} /> : undefined}
      >
        <div className="flex flex-wrap gap-3">
          <Link href="/struktur" className="btn-primary">
            Lihat Struktur <Icon name="arrow" className="h-4 w-4" />
          </Link>
          <Link href="/artikel" className="btn-secondary">
            Baca Artikel <Icon name="article" className="h-4 w-4" />
          </Link>
        </div>
      </Hero>

      <div className="relative z-10 mx-auto -mt-10 grid max-w-6xl grid-cols-2 gap-4 px-4 sm:grid-cols-3">
        <Stat value={counts.articles} label="Artikel terbit" icon="article" />
        <Stat value={counts.members} label="Anggota aktif" icon="people" />
        <Stat value={counts.activities} label="Kegiatan terbit" icon="calendar" />
      </div>

      <Section title="Visi & Misi" id="visi-misi">
        <div className="grid gap-6 md:grid-cols-2">
          <div className="card">
            <h3 className="font-display text-xl font-bold text-primary">Visi</h3>
            <p className="mt-3 whitespace-pre-line text-muted">{settings.vision || 'Belum diisi.'}</p>
          </div>
          <div className="card">
            <h3 className="font-display text-xl font-bold text-primary">Misi</h3>
            {settings.mission.length ? (
              <ol className="mt-3 list-decimal space-y-2 pl-5 text-muted">
                {settings.mission.map((m, i) => <li key={i}>{m}</li>)}
              </ol>
            ) : <p className="mt-3 text-muted">Belum diisi.</p>}
          </div>
        </div>
      </Section>

      {gallery.length > 0 && (
        <Section title="Galeri" id="galeri">
          <div className="relative left-1/2 w-screen -translate-x-1/2">
            <div
              className="gallery-marquee"
              role="group"
              aria-label="Galeri foto kegiatan"
            >
              <div className="gallery-marquee-track">
                {[0, 1, 2, 3].map((copy) => (
                  <ul
                    key={copy}
                    className="gallery-marquee-group"
                    aria-hidden={copy !== 0}
                  >
                    {gallery.map((src, i) => (
                      <li key={`${copy}-${i}`} className="gallery-marquee-item">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={src}
                          alt={copy === 0 ? `Foto kegiatan ${i + 1}` : ''}
                          loading="lazy"
                        />
                      </li>
                    ))}
                  </ul>
                ))}
              </div>
            </div>
          </div>
        </Section>
      )}

      <Section title="Artikel Terbaru" id="artikel">
        {articles.length ? (
          <div className="grid gap-6 md:grid-cols-3">
            {articles.map((a) => <ArticleCard key={a.id} article={a} />)}
          </div>
        ) : <Empty text="Belum ada artikel." />}
        <div className="mt-8 text-center">
          <Link href="/artikel" className="btn-primary">Semua Artikel</Link>
        </div>
      </Section>

      <Section title="Kontak" id="kontak">
        <div className="grid gap-6 md:grid-cols-2">
          <dl className="card space-y-4 text-sm">
            <Row label="Alamat" value={settings.contact_address} />
            <Row label="Telepon" value={settings.contact_phone} />
            <Row label="Email" value={settings.contact_email} />
          </dl>
          <div className="card overflow-hidden p-0">
            <iframe
              title="Peta lokasi PMR Wira SMK Negeri 2 Banyumas"
              src={`https://www.google.com/maps?q=${encodeURIComponent(settings.contact_address || 'SMK Negeri 2 Banyumas')}&output=embed`}
              className="h-full min-h-[18rem] w-full border-0"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              allowFullScreen
            />
          </div>
        </div>
      </Section>
    </>
  );
}

function Stat({ value, label, icon }: { value: number; label: string; icon: IconName }) {
  return (
    <div className="card flex items-center gap-4 text-left">
      <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-primary-soft text-primary">
        <Icon name={icon} className="h-6 w-6" />
      </span>
      <span>
        <span className="block font-display text-3xl font-extrabold leading-none text-primary">{value}</span>
        <span className="mt-2 block text-sm text-muted">{label}</span>
      </span>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="font-semibold text-ink">{label}</dt>
      <dd className="text-muted">{value || '—'}</dd>
    </div>
  );
}
