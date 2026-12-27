type Point = { date: string; views: number };

const WIDTH = 720;
const HEIGHT = 200;
const PAD_X = 8;
const PAD_Y = 16;

function shortDate(iso: string): string {
  const [, month, day] = iso.split('-');
  return `${Number(day)}/${Number(month)}`;
}

/** Grafik garis SVG inline tanpa dependency eksternal. */
export function ViewsChart({ data }: { data: Point[] }) {
  if (!data.length) return null;
  const max = Math.max(1, ...data.map((point) => point.views));
  const stepX = data.length > 1 ? (WIDTH - PAD_X * 2) / (data.length - 1) : 0;
  const y = (value: number) => HEIGHT - PAD_Y - (value / max) * (HEIGHT - PAD_Y * 2);
  const points = data.map((point, index) => `${PAD_X + index * stepX},${y(point.views)}`);
  const line = `M ${points.join(' L ')}`;
  const area = `${line} L ${PAD_X + (data.length - 1) * stepX},${HEIGHT - PAD_Y} L ${PAD_X},${HEIGHT - PAD_Y} Z`;
  const total = data.reduce((sum, point) => sum + point.views, 0);
  const peak = data.reduce((best, point) => (point.views > best.views ? point : best), data[0]);
  const ticks = [0, 0.5, 1].map((ratio) => Math.round(max * ratio));

  return (
    <div>
      <div className="flex flex-wrap items-baseline gap-x-6 gap-y-1">
        <p className="font-display text-3xl font-extrabold tracking-tight text-ink">{total.toLocaleString('id-ID')}</p>
        <p className="text-sm text-muted">kunjungan dalam {data.length} hari</p>
        <p className="text-xs text-muted">Puncak: {peak.views.toLocaleString('id-ID')} pada {shortDate(peak.date)}</p>
      </div>
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        role="img"
        aria-label={`Grafik kunjungan harian ${data.length} hari terakhir, total ${total} kunjungan`}
        className="mt-4 h-44 w-full"
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient id="views-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#6FBE45" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#6FBE45" stopOpacity="0.01" />
          </linearGradient>
        </defs>
        {ticks.map((tick, index) => (
          <g key={`${tick}-${index}`}>
            <line x1={PAD_X} x2={WIDTH - PAD_X} y1={y(tick)} y2={y(tick)} stroke="#E1E9E1" strokeWidth="1" strokeDasharray="3 5" />
            <text x={PAD_X} y={y(tick) - 5} fontSize="10" fill="#8A968E">{tick}</text>
          </g>
        ))}
        <path d={area} fill="url(#views-fill)" />
        <path d={line} fill="none" stroke="#385A45" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
        {data.map((point, index) => (
          <circle key={point.date} cx={PAD_X + index * stepX} cy={y(point.views)} r="2.5" fill="#385A45">
            <title>{`${shortDate(point.date)}: ${point.views} kunjungan`}</title>
          </circle>
        ))}
      </svg>
      <div className="mt-1 flex justify-between text-[11px] text-muted">
        <span>{shortDate(data[0].date)}</span>
        <span>{shortDate(data[data.length - 1].date)}</span>
      </div>
    </div>
  );
}

export function TopArticles({ articles }: { articles: Array<{ id: number; title: string; slug: string; view_count: number }> }) {
  if (!articles.length) {
    return <p className="mt-4 rounded-xl border border-dashed border-line bg-surface px-4 py-6 text-center text-sm text-muted">Belum ada data kunjungan artikel.</p>;
  }
  const max = Math.max(1, ...articles.map((article) => article.view_count));
  return (
    <ol className="mt-1 space-y-3.5">
      {articles.map((article, index) => (
        <li key={article.id}>
          <div className="flex items-baseline justify-between gap-3">
            <a href={`/artikel/${article.slug}`} className="min-w-0 truncate text-sm font-semibold text-ink transition hover:text-primary">
              <span className="mr-2 inline-grid h-5 w-5 place-items-center rounded-md bg-surface text-[10px] font-bold text-muted">{index + 1}</span>
              {article.title}
            </a>
            <span className="shrink-0 text-xs font-bold text-primary-dark">{article.view_count.toLocaleString('id-ID')}</span>
          </div>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-surface" aria-hidden="true">
            <div className="h-full rounded-full bg-gradient-to-r from-primary to-grass-400" style={{ width: `${Math.max(4, (article.view_count / max) * 100)}%` }} />
          </div>
        </li>
      ))}
    </ol>
  );
}
