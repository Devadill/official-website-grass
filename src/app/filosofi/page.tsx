import type { Metadata } from 'next';
import Image from 'next/image';
import { Breadcrumbs } from '@/components/ui';
import { Icon } from '@/components/icons';

export const metadata: Metadata = {
  title: 'Filosofi',
  description: 'Makna nama GRASS dan filosofi lambang PMR Wira SMK Negeri 2 Banyumas.',
};

const emblemElements = [
  {
    number: '01',
    title: 'Perisai hijau',
    text: 'Melambangkan kehidupan, kesejahteraan, dan semangat kemanusiaan.',
    icon: 'shield' as const,
    tone: 'bg-[#EAF1E9] text-[#52765F]',
  },
  {
    number: '02',
    title: 'Tangan yang menopang',
    text: 'Menggambarkan kepedulian, perlindungan, dan kesiapan untuk membantu sesama.',
    icon: 'hands' as const,
    tone: 'bg-[#F7EBDD] text-[#94613D]',
  },
  {
    number: '03',
    title: 'Tujuh tunas rumput',
    text: 'Mewakili Tujuh Prinsip Dasar Gerakan Palang Merah dan Bulan Sabit Merah.',
    icon: 'spark' as const,
    tone: 'bg-[#EAF1E9] text-[#52765F]',
  },
  {
    number: '04',
    title: 'Lambang sekolah',
    text: 'Menegaskan identitas GRASS sebagai bagian dari SMK Negeri 2 Banyumas.',
    icon: 'article' as const,
    tone: 'bg-[#F2EBF5] text-[#795A87]',
  },
  {
    number: '05',
    title: 'Tiga bintang',
    text: 'Mencerminkan keterampilan, kepemimpinan, dan kepedulian.',
    icon: 'spark' as const,
    tone: 'bg-[#F9F1D9] text-[#9A7932]',
  },
  {
    number: '06',
    title: 'Tulisan GRASS',
    text: 'Menjadi pengingat akan ketangguhan, kebersamaan, dan kegigihan.',
    icon: 'people' as const,
    tone: 'bg-[#E7EEF1] text-[#4C6F7D]',
  },
];

const principles = [
  'Kemanusiaan',
  'Kesamaan',
  'Kenetralan',
  'Kemandirian',
  'Kesukarelaan',
  'Kesatuan',
  'Kesemestaan',
];

export default async function FilosofiPage() {
  return (
    <>
      <Breadcrumbs items={[{ href: '/', label: 'Beranda' }, { label: 'Filosofi' }]} />

      <section className="relative isolate mt-5 overflow-hidden bg-[#F8F3ED]">
        <div className="pointer-events-none absolute -left-24 -top-32 h-80 w-80 rounded-full border-[44px] border-[#D99D85]/[0.12]" />
        <div className="pointer-events-none absolute -bottom-28 right-[30%] h-64 w-64 rounded-full bg-[#DCE9DF] blur-3xl" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-[1fr_0.85fr] lg:px-8 lg:py-20">
          <div className="order-2 lg:order-1">
            <h1 className="mt-5 font-display text-4xl font-extrabold leading-[1.08] tracking-tight text-ink sm:text-5xl lg:text-6xl">
              Tumbuh kuat,<br /><span className="text-primary">peduli sesama.</span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-7 text-muted sm:text-lg sm:leading-8">
              Nama dan lambang GRASS merangkum semangat relawan muda PMR Wira SMK Negeri 2 Banyumas: ramah, tangguh, dan selalu siap saling membantu.
            </p>
            <div className="mt-7 inline-flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl border border-[#E8E2DA] bg-white/80 px-4 py-3">
              <span className="text-xs font-bold uppercase tracking-[0.13em] text-muted">GRASS</span>
              <span aria-hidden="true" className="h-4 w-px bg-line" />
              <span className="text-sm font-semibold text-ink">Generation of Red Cross Affable Sterobas</span>
            </div>
          </div>

          <div className="relative order-1 mx-auto w-full max-w-[19rem] sm:max-w-[22rem] lg:order-2">
            <div className="absolute -inset-4 rounded-[2.5rem] bg-[#DCE9DF]/75 blur-xl" />
            <div className="relative overflow-hidden rounded-[2rem] border border-white/80 bg-gradient-to-br from-[#DCE9DF] via-white to-[#F4E7D9] p-5 shadow-[0_24px_70px_rgba(47,77,57,0.12)] sm:rounded-[2.5rem] sm:p-7">
              <div className="absolute -right-10 -top-12 h-44 w-44 rounded-full border-[24px] border-primary/[0.07]" />
              <Image
                src="/logo-pmr-square.webp"
                alt="Lambang GRASS PMR Wira SMK Negeri 2 Banyumas"
                width={320}
                height={320}
                unoptimized
                className="relative mx-auto aspect-square w-full object-contain drop-shadow-[0_14px_20px_rgba(31,48,35,0.12)]"
              />
              <p className="relative mt-2 text-center text-xs font-bold uppercase tracking-[0.16em] text-primary-dark">
                Satu lambang, banyak makna
              </p>
            </div>
            <span className="absolute -bottom-5 -left-2 flex items-center gap-2 rounded-2xl border border-[#F0E7DF] bg-white px-4 py-3 text-xs font-bold text-ink shadow-lg sm:-left-5 sm:text-sm">
              <Icon name="heart" className="h-4 w-4 text-primary" />
              Ramah · tangguh · peduli
            </span>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">Baca lambangnya</p>
            <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">Setiap unsur punya cerita.</h2>
          </div>
          <p className="max-w-md text-sm leading-6 text-muted sm:text-base sm:leading-7">
            Unsur-unsur pada lambang GRASS mengingatkan anggota pada identitas, nilai, dan tujuan bersama.
          </p>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {emblemElements.map((element) => (
            <article key={element.number} className="group rounded-[1.5rem] border border-line/80 bg-white p-5 shadow-[0_8px_24px_rgba(47,77,57,0.04)] transition duration-200 hover:-translate-y-1 hover:shadow-[0_18px_40px_rgba(47,77,57,0.09)] sm:p-6">
              <div className="flex items-center justify-between">
                <span className={`grid h-12 w-12 place-items-center rounded-2xl ${element.tone}`}>
                  <Icon name={element.icon} className="h-6 w-6" />
                </span>
                <span className="font-display text-sm font-extrabold tracking-[0.14em] text-[#B6C7B8]">{element.number}</span>
              </div>
              <h3 className="mt-5 font-display text-lg font-bold text-ink sm:text-xl">{element.title}</h3>
              <p className="mt-2 text-sm leading-6 text-muted">{element.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="bg-[#F1F5F0]">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-14 sm:px-6 sm:py-16 lg:grid-cols-[0.75fr_1.25fr] lg:items-center lg:gap-16 lg:px-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">Tujuh tunas</p>
            <h2 className="mt-3 font-display text-3xl font-extrabold leading-tight tracking-tight text-ink sm:text-4xl">
              Tumbuh dengan prinsip kemanusiaan.
            </h2>
            <p className="mt-4 text-sm leading-7 text-muted sm:text-base">
              Tujuh tunas rumput dalam lambang GRASS mewakili Tujuh Prinsip Dasar Gerakan Palang Merah dan Bulan Sabit Merah.
            </p>
          </div>
          <ol className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {principles.map((principle, index) => (
              <li key={principle} className={`flex min-h-16 items-center gap-3 rounded-2xl border border-white/80 bg-white/80 px-3.5 py-3 shadow-sm ${index === 6 ? 'col-span-2 sm:col-span-1' : ''}`}>
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-primary-soft text-xs font-extrabold text-primary-dark">{index + 1}</span>
                <span className="text-xs font-bold leading-snug text-ink sm:text-sm">{principle}</span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
        <div className="relative overflow-hidden rounded-[1.75rem] bg-[#385A45] px-6 py-9 text-white sm:px-9 sm:py-11">
          <div className="absolute -right-10 -top-20 h-56 w-56 rounded-full border-[32px] border-white/[0.08]" />
          <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-white/65">Semangat GRASS</p>
              <h2 className="mt-2 font-display text-2xl font-extrabold sm:text-3xl">Kuat dalam kebersamaan, hadir untuk sesama.</h2>
              <p className="mt-3 text-sm leading-6 text-white/75">Nilai-nilai ini menjadi pengingat untuk terus belajar, peduli, dan bertumbuh bersama.</p>
            </div>
            <Icon name="heart" className="hidden h-12 w-12 shrink-0 text-white/70 sm:block" />
          </div>
        </div>
      </section>
    </>
  );
}
