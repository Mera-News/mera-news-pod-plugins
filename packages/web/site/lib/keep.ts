// How long a followed story keeps its articles, and the stretches the pod could not check it, as the
// app shows them. Pure, so the tests can reach it.

export type KeepFor = '2d' | '1w' | '1m' | 'always';

/** The choices in the app's order; a new follow keeps 2 days. */
export const KEEP_CHOICES: { value: KeepFor; label: string }[] = [
  { value: '2d', label: '2 days' },
  { value: '1w', label: '1 week' },
  { value: '1m', label: '1 month' },
  { value: 'always', label: 'Always' },
];

/** The small tag on a story in the list: none for the default. */
export function keepTag(k: KeepFor): { label: string; a11y: string } | null {
  if (k === '1w') return { label: '1 week', a11y: 'Keeps articles for 1 week' };
  if (k === '1m') return { label: '1 month', a11y: 'Keeps articles for 1 month' };
  if (k === 'always') return { label: 'Always', a11y: 'Keeps articles always' };
  return null;
}

export interface Gap {
  from: string;
  to: string;
}

const short = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

/** The gap row's line. It never claims the stretches around it are complete. */
export const gapLine = (g: Gap) => `Mera News couldn't check between ${short(g.from)} and ${short(g.to)}`;

export type TimelineItem<E> = { kind: 'entry'; entry: E } | { kind: 'gap'; gap: Gap };

const time = (iso: string | null) => {
  const t = iso ? Date.parse(iso) : NaN;
  return Number.isNaN(t) ? -Infinity : t;
};

/**
 * Entries (newest first, as the pod sends them) with each gap placed where its end falls. A gap
 * older than every loaded entry waits for the next page, unless the timeline is complete.
 */
export function withGaps<E extends { publishedAt: string | null }>(entries: E[], gaps: Gap[], complete: boolean): TimelineItem<E>[] {
  const pending = [...gaps].sort((a, b) => time(b.to) - time(a.to));
  const out: TimelineItem<E>[] = [];
  for (const entry of entries) {
    while (pending.length && time(pending[0].to) > time(entry.publishedAt)) out.push({ kind: 'gap', gap: pending.shift()! });
    out.push({ kind: 'entry', entry });
  }
  if (complete) out.push(...pending.map((gap) => ({ kind: 'gap' as const, gap })));
  return out;
}
