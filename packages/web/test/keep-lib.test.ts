import assert from 'node:assert/strict';
import { test } from 'node:test';
import { gapLine, keepTag, withGaps } from '../site/lib/keep';

const e = (id: string, publishedAt: string | null) => ({ id, publishedAt });
const shape = (items: ReturnType<typeof withGaps<{ id: string; publishedAt: string | null }>>) => items.map((i) => (i.kind === 'entry' ? i.entry.id : `gap:${i.gap.to.slice(5, 10)}`));

test('a gap sits where its end falls, newest first; an older one waits for the next page unless the timeline is complete', () => {
  const entries = [e('a', '2026-01-10T12:00:00Z'), e('b', '2026-01-05T12:00:00Z'), e('c', null)];
  const gaps = [{ from: '2026-01-01T00:00:00Z', to: '2026-01-02T00:00:00Z' }, { from: '2026-01-06T00:00:00Z', to: '2026-01-08T00:00:00Z' }];
  assert.deepEqual(shape(withGaps(entries, gaps, false)), ['a', 'gap:01-08', 'b', 'gap:01-02', 'c'], 'an entry with no date comes after every gap');
  assert.deepEqual(shape(withGaps(entries.slice(0, 2), gaps, false)), ['a', 'gap:01-08', 'b']);
  assert.deepEqual(shape(withGaps(entries.slice(0, 2), gaps, true)), ['a', 'gap:01-08', 'b', 'gap:01-02']);
  assert.deepEqual(shape(withGaps([], gaps, true)), ['gap:01-08', 'gap:01-02'], 'an empty story still shows its gaps');
});

test('the list tag shows only a setting other than 2 days, and the gap line names both dates', () => {
  assert.equal(keepTag('2d'), null);
  assert.deepEqual(keepTag('always'), { label: 'Always', a11y: 'Keeps articles always' });
  assert.equal(gapLine({ from: '2026-01-06T12:00:00Z', to: '2026-01-08T12:00:00Z' }), "Mera News couldn't check between 6 Jan and 8 Jan");
});
