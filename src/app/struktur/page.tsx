import type { Metadata } from 'next';
import { Breadcrumbs, Empty } from '@/components/ui';
import { listMembers, listOrgPositions, type Member, type OrgPosition } from '@/lib/data';
import { formatDate } from '@/lib/format';
import { safeImageSrc } from '@/lib/urls';
import { Icon } from '@/components/icons';

export const metadata: Metadata = {
  title: 'Struktur Organisasi',
  description: 'Struktur organisasi dan daftar anggota PMR Wira.',
};

export const dynamic = 'force-dynamic';

function PositionCard({ position, featured = false }: { position: OrgPosition; featured?: boolean }) {
  const avatar = safeImageSrc(position.avatar_url);

  return (
    <li className={`group relative flex min-w-0 items-center gap-3 overflow-hidden rounded-2xl border bg-white p-3.5 transition duration-200 hover:-translate-y-0.5 hover:shadow-lg sm:gap-4 sm:p-4 ${
      featured
        ? 'border-primary/20 shadow-[0_8px_24px_rgba(47,77,57,0.07)]'
        : 'border-line/80 shadow-[0_5px_18px_rgba(47,77,57,0.045)]'
    }`}>
      <span className="absolute inset-y-3 left-0 w-1 rounded-r-full bg-primary/30 transition-colors group-hover:bg-primary" aria-hidden="true" />
      {avatar ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={avatar} alt="" loading="lazy" className={`shrink-0 rounded-full object-cover ring-2 ring-white shadow-sm ${featured ? 'h-14 w-14 sm:h-16 sm:w-16' : 'h-12 w-12 sm:h-14 sm:w-14'}`} />
      ) : (
        <span className={`grid shrink-0 place-items-center rounded-full bg-[#E8EEE7] font-display font-bold text-primary-dark ring-2 ring-white shadow-sm ${featured ? 'h-14 w-14 text-xl sm:h-16 sm:w-16' : 'h-12 w-12 text-lg sm:h-14 sm:w-14'}`} aria-hidden="true">
          {position.name.charAt(0).toUpperCase()}
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className="block break-words font-display text-sm font-bold leading-snug text-ink sm:text-[15px]">{position.name}</span>
        <span className="mt-1 block break-words text-xs font-semibold leading-snug text-primary-dark sm:text-sm">{position.title}</span>
      </span>
    </li>
  );
}

function tenureRange(member: Member): string {
  const start = member.tenure_start ? formatDate(member.tenure_start) : '';
  const end = member.tenure_end ? formatDate(member.tenure_end) : '';
  if (!start && !end) return '—';
  if (start && end) return `${start} – ${end}`;
  return start ? `Sejak ${start}` : `Sampai ${end}`;
}

function formatGroupName(name: string) {  const normalized = name.toLowerCase().replace(/[^a-z]/g, '');
  if (normalized === 'penanggungjawab') return 'Penanggung Jawab';
  return name
    .split(/[\s_-]+/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

function PositionGroup({ name, positions, featured = false, paired = false }: { name: string; positions: OrgPosition[]; featured?: boolean; paired?: boolean }) {
  return (
    <section className={`relative rounded-[1.75rem] border p-4 sm:p-6 ${
      featured
        ? 'border-primary/15 bg-gradient-to-br from-white via-white to-[#F1F5EF] shadow-[0_14px_40px_rgba(47,77,57,0.07)]'
        : 'border-line/80 bg-white/80 shadow-[0_8px_28px_rgba(47,77,57,0.045)]'
    }`}>
      <div className="mb-4 flex items-center justify-between gap-3 sm:mb-5">
        <h3 className="flex min-w-0 items-center gap-2.5 font-display text-base font-extrabold text-ink sm:text-lg">
          <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${featured ? 'bg-primary text-white' : 'bg-primary-soft text-primary-dark'}`}>
            <Icon name="people" className="h-4 w-4" />
          </span>
          <span className="break-words">{name}</span>
        </h3>
      </div>
      <ul className={`grid w-full gap-3 ${
        featured
          ? 'mx-auto max-w-3xl sm:grid-cols-2'
          : paired
            ? positions.length === 1
              ? 'mx-auto max-w-md'
              : 'xl:grid-cols-2'
            : 'grid-cols-1 min-[480px]:grid-cols-2 lg:grid-cols-4'
      }`}>
        {positions.map((position, index) => (
          <PositionCard key={`${position.name}-${position.title}-${index}`} position={position} featured={featured} />
        ))}
      </ul>
    </section>
  );
}

function OrganizationTier({ groups }: { groups: [string, OrgPosition[]][] }) {
  const paired = groups.length === 2;

  return (
    <div className={`relative flex w-full flex-col items-center gap-4 pt-8 ${paired ? 'sm:flex-row sm:justify-center sm:gap-5' : ''}`}>
      <span className={`absolute left-1/2 top-0 w-px -translate-x-1/2 bg-primary/30 ${paired ? 'h-8 sm:h-4' : 'h-8'}`} aria-hidden="true" />
      {paired && (
        <>
          <span className="absolute left-1/4 right-1/4 top-4 hidden h-px bg-primary/30 sm:block" aria-hidden="true" />
          {groups.map(([name], index) => (
            <span
              key={`connector-${name}`}
              className={`absolute left-1/2 top-4 hidden h-4 w-px -translate-x-1/2 bg-primary/30 sm:block ${index === 0 ? 'sm:left-1/4' : 'sm:left-3/4'}`}
              aria-hidden="true"
            />
          ))}
        </>
      )}
      {groups.map(([name, positions], index) => (
        <div key={name} className={`relative w-full ${paired ? 'max-w-[34rem] sm:flex-1' : 'max-w-6xl'}`}>
          {paired && index > 0 && (
            <span className="absolute -top-4 left-1/2 h-4 w-px -translate-x-1/2 bg-primary/30 sm:hidden" aria-hidden="true" />
          )}
          <PositionGroup name={formatGroupName(name)} positions={positions} paired={paired} />
        </div>
      ))}
    </div>
  );
}

export default async function StrukturPage() {
  const [positions, members] = await Promise.all([listOrgPositions(), listMembers()]);
  const groups = new Map<string, OrgPosition[]>();
  for (const position of positions) {
    groups.set(position.group_key, [...(groups.get(position.group_key) ?? []), position]);
  }
  const groupOrder = (name: string) => {
    const normalized = name.toLowerCase().replace(/[^a-z]/g, '');
    if (normalized.includes('pembina')) return 0;
    if (normalized.includes('wakil')) return 2;
    if (normalized.includes('ketua')) return 1;
    if (normalized.includes('sekretaris')) return 3;
    if (normalized.includes('bendahara')) return 4;
    if (normalized.includes('penanggungjawab')) return 5;
    return 6;
  };
  const groupedPositions = [...groups.entries()].sort(([first], [second]) => groupOrder(first) - groupOrder(second));
  const featuredGroup = groupedPositions[0];
  const otherGroups = groupedPositions.slice(1);
  const leadershipGroups = otherGroups.filter(([name]) => [1, 2].includes(groupOrder(name)));
  const administrationGroups = otherGroups.filter(([name]) => [3, 4].includes(groupOrder(name)));
  const additionalGroups = otherGroups.filter(([name]) => groupOrder(name) > 4);
  const tiers = [
    ...(leadershipGroups.length ? [leadershipGroups] : []),
    ...(administrationGroups.length ? [administrationGroups] : []),
    ...additionalGroups.map((group) => [group]),
  ];

  return (
    <>
      <Breadcrumbs items={[{ href: '/', label: 'Beranda' }, { label: 'Struktur' }]} />

      <section className="relative isolate mt-5 overflow-hidden bg-[#F1F4EE] sm:mt-7">
        <div className="pointer-events-none absolute -right-20 -top-28 h-72 w-72 rounded-full border-[36px] border-primary/[0.06] sm:-right-8 sm:h-96 sm:w-96" aria-hidden="true" />
        <div className="pointer-events-none absolute -bottom-36 -left-20 h-72 w-72 rounded-full bg-[#E2E9DF] blur-3xl" aria-hidden="true" />
        <div className="relative mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
          <div className="mx-auto max-w-3xl text-center">
            <p className="inline-flex items-center gap-2 rounded-full border border-primary/15 bg-white/80 px-3.5 py-2 text-[11px] font-bold uppercase tracking-[0.16em] text-primary-dark shadow-sm sm:text-xs">
              <span className="h-1.5 w-1.5 rounded-full bg-[#C78650]" aria-hidden="true" />
              PMR Wira · SMK Negeri 2 Banyumas
            </p>
            <h1 className="mt-5 font-display text-3xl font-extrabold leading-tight tracking-tight text-ink sm:text-5xl">
              Struktur Organisasi
            </h1>
            <p className="mx-auto mt-4 max-w-xl text-sm leading-6 text-muted sm:text-base sm:leading-7">
              Kenali orang-orang yang bekerja bersama, merawat kepedulian, dan menggerakkan setiap kegiatan PMR Wira.
            </p>
            <div className="mt-7 flex flex-wrap items-center justify-center gap-2.5 text-xs font-semibold text-primary-dark sm:gap-3 sm:text-sm">
              <span className="rounded-full border border-primary/10 bg-white/80 px-3.5 py-2">{positions.length} pengurus</span>
              <span className="h-1 w-1 rounded-full bg-[#C78650]" aria-hidden="true" />
              <span className="rounded-full border border-primary/10 bg-white/80 px-3.5 py-2">{groups.size} kelompok</span>
              <span className="h-1 w-1 rounded-full bg-[#C78650]" aria-hidden="true" />
              <span className="rounded-full border border-primary/10 bg-white/80 px-3.5 py-2">{members.length} anggota</span>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8 lg:py-16" aria-labelledby="bagan-title">
        <div className="mb-7 flex flex-col gap-2 sm:mb-9 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">Satu tim, banyak peran</p>
            <h2 id="bagan-title" className="mt-2 font-display text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">Bagan Kepengurusan</h2>
          </div>
          <p className="max-w-md text-sm leading-6 text-muted sm:text-right">Setiap peran saling terhubung untuk menjaga semangat kemanusiaan tetap bergerak.</p>
        </div>

        {groupedPositions.length ? (
          <div className="mx-auto max-w-6xl">
            {featuredGroup && (
              <div className="mx-auto max-w-4xl">
                <PositionGroup name={formatGroupName(featuredGroup[0])} positions={featuredGroup[1]} featured />
              </div>
            )}
            {tiers.map((tier, index) => (
              <OrganizationTier key={`tier-${index}`} groups={tier} />
            ))}
          </div>
        ) : (
          <Empty text="Struktur organisasi belum tersedia." />
        )}
      </section>

      <section className="border-t border-line/70 bg-[#F7F7F3]" aria-labelledby="anggota-title">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8 lg:py-16">
          <div className="mb-7 sm:mb-8">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">Bertumbuh bersama</p>
            <h2 id="anggota-title" className="mt-2 font-display text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">Daftar Anggota</h2>
            <p className="mt-2 text-sm text-muted">Anggota aktif PMR Wira yang siap belajar dan melayani.</p>
          </div>
          {members.length ? (
            <div className="overflow-x-auto rounded-2xl border border-line/80 bg-white shadow-[0_8px_24px_rgba(47,77,57,0.05)]">
              <table className="min-w-[34rem] divide-y divide-line text-sm">
                <caption className="sr-only">Daftar anggota aktif</caption>
                <thead className="bg-[#EEF2EC] text-left">
                  <tr>
                    <th scope="col" className="px-4 py-3.5 font-semibold sm:px-6">Nama</th>
                    <th scope="col" className="px-4 py-3.5 font-semibold sm:px-6">Kelas</th>
                    <th scope="col" className="px-4 py-3.5 font-semibold sm:px-6">Jabatan</th>
                    <th scope="col" className="px-4 py-3.5 font-semibold sm:px-6">Masa jabatan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line bg-white">
                  {members.map((member, index) => (
                    <tr key={`${member.name}-${index}`}>
                      <td className="px-4 py-3.5 font-medium text-ink sm:px-6">{member.name}</td>
                      <td className="px-4 py-3.5 text-muted sm:px-6">{member.class_name || '—'}</td>
                      <td className="px-4 py-3.5 text-muted sm:px-6">{member.position || 'Anggota'}</td>
                      <td className="px-4 py-3.5 text-muted sm:px-6">{tenureRange(member)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <Empty text="Belum ada anggota aktif." />
          )}
        </div>
      </section>
    </>
  );
}
