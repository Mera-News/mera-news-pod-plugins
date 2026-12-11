'use client';

import { useMemo, useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ALPHA2_CODES, KEY_PAGE, regionName, requestKey, type KeyRequest } from '@/lib/key-request';

// The option lists and wording are copied from the mera.news key form.
const INDUSTRIES: [string, string][] = [
  ['personal', 'Personal use'],
  ['news-media', 'News and media'],
  ['software', 'Software and technology'],
  ['finance', 'Finance'],
  ['research-education', 'Research and education'],
  ['government', 'Government and public sector'],
  ['marketing', 'Marketing and communications'],
  ['non-profit', 'Non-profit'],
  ['other', 'Other'],
];
const USES: [string, string][] = [
  ['own-ai-tools', 'Read news in my own AI tools'],
  ['build-app', 'Build news into an app or product'],
  ['research', 'Research or analysis'],
  ['team-topics', 'Follow topics for my team or business'],
  ['try-out', 'Try it out'],
  ['other', 'Other'],
];

// Refuses what the server refuses in practice (a@b.c, a@b..com).
const EMAIL = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)*\.[A-Za-z]{2,}$/;
const SELECT = 'h-8 w-full min-w-0 rounded-full border bg-card px-3 text-[13px] outline-none focus-visible:border-primary max-md:h-11 max-md:text-[16px]';

type Choice = 'country' | 'industry' | 'use';

/** Asks Mera News for a free key. On success it says to check the email; the caller shows where to paste it. */
export function KeyRequestForm({ onSent }: { onSent?: () => void }) {
  const [email, setEmail] = useState('');
  const [pick, setPick] = useState<Record<Choice, string>>({ country: '', industry: '', use: '' });
  const [other, setOther] = useState<Record<Choice, string>>({ country: '', industry: '', use: '' });
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'error' | 'network'>('idle');
  const [invalid, setInvalid] = useState(false);
  const countries = useMemo(() => ALPHA2_CODES.map((c) => [c, regionName(c)] as [string, string]).sort((a, b) => a[1].localeCompare(b[1])), []);

  if (state === 'network') {
    return (
      <p>
        Mera News could not reach mera.news from here.{' '}
        <a href={KEY_PAGE} target="_blank" rel="noopener noreferrer" className="text-accent-foreground underline decoration-primary/60 underline-offset-[3px]">
          Get a key on mera.news
        </a>
      </p>
    );
  }
  if (state === 'sent') return <p role="status">Check your email, then paste the key here.</p>;

  const complete = EMAIL.test(email.trim()) && (['country', 'industry', 'use'] as Choice[]).every((c) => pick[c] && (pick[c] !== 'other' || other[c].trim()));
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!complete) return setInvalid(true);
    setInvalid(false);
    setState('sending');
    const body: KeyRequest = { email: email.trim(), ...pick };
    for (const c of ['country', 'industry', 'use'] as Choice[]) if (pick[c] === 'other') body[`${c}Other`] = other[c].trim();
    const r = await requestKey(body);
    setState(r === 'ok' ? 'sent' : r);
    if (r === 'ok') onSent?.();
  };

  const choice = (c: Choice, label: string, options: [string, string][]) => (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={`key-${c}`} className="text-[12px] text-muted-foreground">
        {label}
      </label>
      <select id={`key-${c}`} value={pick[c]} disabled={state === 'sending'} onChange={(e) => setPick((p) => ({ ...p, [c]: e.target.value }))} className={SELECT}>
        <option value="" disabled>
          Choose one
        </option>
        {options.map(([v, n]) => (
          <option key={v} value={v}>
            {n}
          </option>
        ))}
        {c === 'country' && <option value="other">Other</option>}
      </select>
      {pick[c] === 'other' && (
        <Input aria-label={`Type your ${label.toLowerCase()}`} maxLength={200} value={other[c]} disabled={state === 'sending'} onChange={(e) => setOther((o) => ({ ...o, [c]: e.target.value }))} />
      )}
    </div>
  );

  return (
    <form onSubmit={submit} noValidate className="flex max-w-[420px] flex-col gap-3">
      <div className="flex flex-col gap-1.5">
        <label htmlFor="key-email" className="text-[12px] text-muted-foreground">
          Email
        </label>
        <Input id="key-email" type="email" inputMode="email" autoComplete="email" maxLength={254} value={email} disabled={state === 'sending'} onChange={(e) => setEmail(e.target.value)} />
      </div>
      {choice('country', 'Country', countries)}
      {choice('industry', 'Work', INDUSTRIES)}
      {choice('use', 'Use', USES)}
      {pick.use === 'build-app' && <p className="text-[13px] text-muted-foreground">Showing the news to your customers needs a written agreement with Mera Labs.</p>}
      {invalid && (
        <p role="alert" className="text-[13px] text-destructive">
          Fill in every field with a valid email address.
        </p>
      )}
      {state === 'error' && (
        <p role="alert" className="text-[13px] text-destructive">
          Something went wrong. Try again.
        </p>
      )}
      <Button type="submit" className="self-start" disabled={state === 'sending'}>
        {state === 'sending' ? 'Sending' : 'Send me a key'}
      </Button>
    </form>
  );
}
