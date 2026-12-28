import type { Metadata } from 'next';
import { CalendarDays, CircleHelp, Goal, Trophy } from 'lucide-react';

export const metadata: Metadata = {
  title: 'İY/MS Kuponları | BetSmart',
  description: 'BetSmart maç kuponları',
  robots: { index: false, follow: false },
};

interface SharedMatch {
  home: string;
  away: string;
  league: string;
  datetime: string;
}

interface SharedCoupon {
  id: number;
  owner: 'mine' | 'partner';
  match1: { iy: string; ms: string };
  match2: { iy: string; ms: string };
}

interface SharedPayload {
  version: 1;
  matches: [SharedMatch, SharedMatch];
  coupons: SharedCoupon[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isScore(value: unknown): value is string {
  return typeof value === 'string' && /^\d{1,2}-\d{1,2}$/.test(value);
}

function readMatch(value: unknown): SharedMatch | null {
  if (!isRecord(value)) return null;
  const { home, away, league, datetime } = value;
  if ([home, away, league, datetime].some((part) => typeof part !== 'string')) return null;
  if ([home, away, league, datetime].some((part) => (part as string).length > 120)) return null;
  return { home: home as string, away: away as string, league: league as string, datetime: datetime as string };
}

function readCoupon(value: unknown): SharedCoupon | null {
  if (!isRecord(value) || !isRecord(value.match1) || !isRecord(value.match2)) return null;
  const { id, owner } = value;
  const match1 = value.match1;
  const match2 = value.match2;
  if (!Number.isInteger(id) || (owner !== 'mine' && owner !== 'partner')) return null;
  if (![match1.iy, match1.ms, match2.iy, match2.ms].every(isScore)) return null;
  return {
    id: id as number,
    owner,
    match1: { iy: match1.iy as string, ms: match1.ms as string },
    match2: { iy: match2.iy as string, ms: match2.ms as string },
  };
}

function decodePayload(encoded: string | undefined): SharedPayload | null {
  if (!encoded || encoded.length > 12000 || !/^[A-Za-z0-9_-]+$/.test(encoded)) return null;
  try {
    const json = Buffer.from(encoded, 'base64url').toString('utf8');
    const value: unknown = JSON.parse(json);
    if (!isRecord(value) || value.version !== 1 || !Array.isArray(value.matches) || !Array.isArray(value.coupons)) return null;
    if (value.matches.length !== 2 || value.coupons.length === 0 || value.coupons.length > 40) return null;
    const match1 = readMatch(value.matches[0]);
    const match2 = readMatch(value.matches[1]);
    const coupons = value.coupons.map(readCoupon);
    if (!match1 || !match2 || coupons.some((coupon) => coupon === null)) return null;
    return { version: 1, matches: [match1, match2], coupons: coupons as SharedCoupon[] };
  } catch {
    return null;
  }
}

function formatMatchTime(datetime: string) {
  const match = datetime.match(/(?:T|\s)(\d{2}:\d{2})/);
  return match?.[1] ?? '';
}

export default function SharedCouponsPage({ searchParams }: { searchParams: { data?: string } }) {
  const payload = decodePayload(searchParams.data);

  if (!payload) {
    return (
      <main className="min-h-screen bg-[#080912] px-4 py-12 text-white">
        <section className="mx-auto max-w-lg rounded-3xl border border-white/10 bg-[#111321] p-6 text-center shadow-2xl">
          <CircleHelp className="mx-auto mb-3 h-10 w-10 text-violet-300" />
          <h1 className="text-xl font-bold">Kupon bağlantısı açılmadı</h1>
          <p className="mt-2 text-sm text-slate-400">Bağlantı eksik veya geçersiz olabilir. Kuponu oluşturan kişiden yeni bağlantı isteyin.</p>
        </section>
      </main>
    );
  }

  const [match1, match2] = payload.matches;
  const ownerLabel = payload.coupons.every((coupon) => coupon.owner === 'mine')
    ? 'Benim kuponlarım'
    : payload.coupons.every((coupon) => coupon.owner === 'partner')
      ? 'Ortağımın kuponları'
      : 'Tüm kuponlar';

  return (
    <main className="min-h-screen bg-[radial-gradient(ellipse_at_top,_rgba(107,33,168,0.22),_transparent_40%),#080912] px-3 py-6 text-white sm:px-6 sm:py-10">
      <div className="mx-auto max-w-3xl">
        <header className="mb-5 flex items-center gap-3 px-1 sm:mb-7">
          <div className="grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-violet-500 to-fuchsia-600 shadow-lg shadow-violet-900/40">
            <Goal className="h-6 w-6" />
          </div>
          <div>
            <div className="text-xs font-bold uppercase tracking-[0.18em] text-violet-300">BetSmart</div>
            <h1 className="text-xl font-extrabold sm:text-2xl">İY/MS kuponları</h1>
          </div>
        </header>

        <section className="mb-4 overflow-hidden rounded-3xl border border-violet-400/20 bg-[#111321]/95 shadow-[0_24px_80px_rgba(0,0,0,0.35)] sm:mb-6">
          <div className="bg-gradient-to-r from-violet-950/70 via-[#15162b] to-blue-950/50 p-4 sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-violet-100">
                <Trophy className="h-4 w-4 text-amber-300" />
                {ownerLabel}
              </div>
              <span className="rounded-full border border-violet-300/20 bg-black/20 px-3 py-1 text-xs font-semibold text-slate-300">
                {payload.coupons.length} kupon · 2 maç
              </span>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              {[match1, match2].map((match, index) => (
                <div key={`${match.home}-${match.away}`} className="rounded-2xl border border-white/10 bg-black/20 p-3 sm:p-4">
                  <div className="mb-2 flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-violet-300">
                    <CalendarDays className="h-3.5 w-3.5" /> Maç {index + 1}{formatMatchTime(match.datetime) ? ` · ${formatMatchTime(match.datetime)}` : ''}
                  </div>
                  <div className="text-sm font-bold leading-snug sm:text-base">{match.home} <span className="px-1 text-violet-300">vs</span> {match.away}</div>
                  <div className="mt-1 text-xs text-slate-400">{match.league}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="space-y-3">
          {payload.coupons.map((coupon, index) => (
            <article key={`${coupon.owner}-${coupon.id}-${index}`} className="rounded-2xl border border-white/[0.09] bg-[#111321]/95 p-3.5 shadow-lg shadow-black/10 sm:p-4">
              <div className="mb-3 flex items-center justify-between gap-3">
                <h2 className="text-sm font-extrabold sm:text-base">Kupon {coupon.id}</h2>
                <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${coupon.owner === 'mine' ? 'bg-violet-500/15 text-violet-200' : 'bg-blue-500/15 text-blue-200'}`}>
                  {coupon.owner === 'mine' ? 'Ben' : 'Ortağım'}
                </span>
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                {[
                  { match: match1, prediction: coupon.match1, number: 1 },
                  { match: match2, prediction: coupon.match2, number: 2 },
                ].map(({ match, prediction, number }) => (
                  <div key={number} className="rounded-xl border border-white/[0.07] bg-[#0b0d18] p-3">
                    <div className="mb-2 truncate text-xs font-semibold text-slate-300">{match.home} – {match.away}</div>
                    <div className="flex items-center gap-2">
                      <span className="rounded-lg bg-violet-500/15 px-2.5 py-1.5 text-xs font-bold text-violet-200">İY {prediction.iy}</span>
                      <span className="text-slate-600">→</span>
                      <span className="rounded-lg bg-emerald-500/15 px-2.5 py-1.5 text-xs font-bold text-emerald-200">MS {prediction.ms}</span>
                    </div>
                  </div>
                ))}
              </div>
            </article>
          ))}
        </section>

        <footer className="px-1 pb-4 pt-5 text-center text-[11px] text-slate-500">
          İY: İlk yarı skoru · MS: Maç sonu skoru
        </footer>
      </div>
    </main>
  );
}
