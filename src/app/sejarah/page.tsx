import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { Breadcrumbs } from '@/components/ui';
import { Icon } from '@/components/icons';

export const metadata: Metadata = {
  title: 'Sejarah',
  description: 'Kisah lahirnya nama GRASS, identitas PMR Wira SMK Negeri 2 Banyumas.',
};

const founders = [
  { name: 'Unang Fauzi', className: 'TAV 3' },
  { name: 'Yosep Sudarmanto', className: 'TAV 3' },
  { name: 'Monica Mei Dwi Romelan', className: 'TAV 2' },
];

export default async function SejarahPage() {
  return (
    <>
      <Breadcrumbs items={[{ href: '/', label: 'Beranda' }, { label: 'Sejarah' }]} />

      <section className="relative isolate mt-5 overflow-hidden bg-[#F8F3ED]">
        <div className="pointer-events-none absolute -right-20 -top-24 h-80 w-80 rounded-full border-[42px] border-[#52765F]/[0.07]" />
        <div className="pointer-events-none absolute -bottom-28 left-[35%] h-64 w-64 rounded-full bg-[#E8BCA8]/20 blur-3xl" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-8 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-[1.2fr_0.8fr] lg:px-8 lg:py-20">
          <div>
            <h1 className="mt-5 max-w-2xl font-display text-4xl font-extrabold leading-[1.08] tracking-tight text-ink sm:text-5xl lg:text-6xl">
              Kisah di balik nama <span className="text-primary">GRASS.</span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-7 text-muted sm:text-lg sm:leading-8">
              Identitas yang tumbuh dari kebersamaan, agar PMR Wira SMK Negeri 2 Banyumas lebih mudah dikenal dan terus membawa semangat menolong.
            </p>
            <a href="#perjalanan" className="mt-7 inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-bold text-white shadow-[0_8px_20px_rgba(67,103,77,0.16)] transition hover:-translate-y-0.5 hover:bg-primary-dark">
              Telusuri ceritanya <Icon name="arrow" className="h-4 w-4" />
            </a>
          </div>
          <div className="relative mx-auto w-full max-w-[19rem] sm:max-w-[22rem]">
            <div className="absolute inset-5 rounded-[2.5rem] bg-[#DCE9DF] blur-2xl" />
            <div className="relative grid aspect-square place-items-center overflow-hidden rounded-[2rem] border border-white/80 bg-white/75 shadow-[0_24px_70px_rgba(47,77,57,0.12)] sm:rounded-[2.5rem]">
              <span className="absolute -right-10 -top-12 h-44 w-44 rounded-full border-[24px] border-primary/[0.06]" />
              <Image
                src="/logo-pmr-square.webp"
                alt="Lambang GRASS PMR Wira SMK Negeri 2 Banyumas"
                width={320}
                height={320}
                unoptimized
                className="relative h-3/4 w-3/4 -translate-y-3 object-contain drop-shadow-[0_12px_18px_rgba(31,48,35,0.12)]"
              />
              <span className="absolute bottom-4 rounded-full bg-primary-soft px-4 py-2 text-xs font-bold tracking-[0.14em] text-primary-dark">
                PMR WIRA · BANYUMAS
              </span>
            </div>
          </div>
        </div>
      </section>

      <section id="perjalanan" className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-[0.72fr_1.28fr] lg:gap-16">
          <div className="lg:sticky lg:top-32 lg:self-start">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">Awal mula</p>
            <h2 className="mt-3 font-display text-3xl font-extrabold leading-tight tracking-tight text-ink sm:text-4xl">
              Dari gagasan sederhana, lahir identitas bersama.
            </h2>
            <p className="mt-4 text-sm leading-7 text-muted sm:text-base">
              Nama GRASS hadir untuk memberi PMR Wira sebuah sebutan yang mudah diingat sekaligus menyimpan nilai kebersamaan.
            </p>
          </div>

          <div className="relative space-y-5 before:absolute before:bottom-8 before:left-[1.15rem] before:top-8 before:w-px before:bg-primary/20 sm:space-y-6">
            <article className="relative rounded-[1.5rem] border border-line/80 bg-white p-5 shadow-[0_12px_35px_rgba(47,77,57,0.06)] sm:p-7">
              <div className="flex items-start gap-4 sm:gap-5">
                <span className="relative z-10 grid h-10 w-10 shrink-0 place-items-center rounded-full border-4 border-white bg-primary text-xs font-extrabold text-white shadow-sm">01</span>
                <div className="min-w-0 pt-1">
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">Tahun 2016</p>
                  <h3 className="mt-2 font-display text-xl font-bold text-ink sm:text-2xl">GRASS mulai diperkenalkan</h3>
                  <p className="mt-3 text-sm leading-7 text-muted sm:text-base">
                    Pada 2016, tiga anggota PMR Wira angkatan 2016/2017 menggagas nama GRASS agar organisasi lebih mudah dikenali.
                  </p>
                </div>
              </div>
            </article>

            <article className="relative rounded-[1.5rem] border border-line/80 bg-[#F8F3ED] p-5 sm:p-7">
              <div className="flex items-start gap-4 sm:gap-5">
                <span className="relative z-10 grid h-10 w-10 shrink-0 place-items-center rounded-full border-4 border-[#F8F3ED] bg-[#D99D85] text-xs font-extrabold text-white shadow-sm">02</span>
                <div className="min-w-0 flex-1 pt-1">
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#94613D]">Para penggagas</p>
                  <h3 className="mt-2 font-display text-xl font-bold text-ink sm:text-2xl">Tiga anggota, satu gagasan</h3>
                  <ul className="mt-4 grid gap-2 sm:grid-cols-3">
                    {founders.map((founder, index) => (
                      <li key={founder.name} className="rounded-xl border border-white/80 bg-white/80 p-3.5">
                        <span className="block text-[10px] font-bold uppercase tracking-[0.15em] text-[#B08B76]">0{index + 1}</span>
                        <span className="mt-1 block text-sm font-bold leading-snug text-ink">{founder.name}</span>
                        <span className="mt-1 block text-xs text-muted">{founder.className}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </article>

            <article className="relative overflow-hidden rounded-[1.5rem] bg-[#385A45] p-5 text-white sm:p-7">
              <div className="absolute -right-10 -top-16 h-48 w-48 rounded-full border-[28px] border-white/[0.08]" />
              <div className="relative flex items-start gap-4 sm:gap-5">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border-4 border-[#385A45] bg-white text-xs font-extrabold text-primary-dark shadow-sm">03</span>
                <div className="pt-1">
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-white/65">Makna nama</p>
                  <h3 className="mt-2 font-display text-xl font-bold sm:text-2xl">Bertumbuh bersama, tetap tangguh.</h3>
                  <p className="mt-3 max-w-xl text-sm leading-7 text-white/80 sm:text-base">
                    GRASS merupakan singkatan dari <span className="font-semibold text-white">Generation of Red Cross Affable Sterobas</span>—generasi Palang Merah yang ramah di SMK Negeri 2 Banyumas. Seperti rumput, semangatnya melambangkan kebersamaan, ketangguhan, dan kegigihan.
                  </p>
                </div>
              </div>
            </article>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6 sm:pb-20 lg:px-8">
        <div className="flex flex-col gap-5 rounded-[1.5rem] border border-line/80 bg-white p-5 shadow-[0_10px_30px_rgba(47,77,57,0.05)] sm:flex-row sm:items-center sm:justify-between sm:p-7">
          <div className="flex items-start gap-4">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-primary-soft text-primary">
              <Icon name="article" className="h-6 w-6" />
            </span>
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-primary">Ingin membaca lebih lanjut?</p>
              <h2 className="mt-1 font-display text-lg font-bold text-ink sm:text-xl">Dokumen sejarah PMR Wira</h2>
              <p className="mt-1 text-sm text-muted">Buka dokumen referensi lengkap dalam format PDF.</p>
            </div>
          </div>
          <Link href="/docs/sejarah.pdf" className="btn-primary shrink-0" prefetch={false}>
            Buka dokumen <Icon name="arrow" className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </>
  );
}
