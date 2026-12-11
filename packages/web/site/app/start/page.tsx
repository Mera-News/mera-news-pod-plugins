'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { pageOf, AiScreen, LoginScreen, ProfileScreen, SourceScreen, STEPS, type Step } from '@/components/start/screens';
import { StartTopBar } from '@/components/start/top-bar';
import { useApi, useConnection, usePost, type Status } from '@/components/session';

export default function StartPage() {
  const c = useConnection();
  return c.kind === 'ready' ? <Start status={c.status} /> : null;
}

function Start({ status }: { status: Status }) {
  const router = useRouter();
  const get = useApi();
  const post = usePost();
  const saved = status.firstRun?.step;
  const [step, setStep] = useState<Step>(() => (STEPS.includes(saved as Step) ? (saved as Step) : 'source'));
  const [live, setLive] = useState(status);
  const once = useRef(false);

  // A finished first run has nothing to show here.
  useEffect(() => {
    if (!saved || saved === 'done') router.replace('/');
  }, [saved, router]);
  // The AI screen reads the status as it is now, not as the page opened.
  useEffect(() => {
    get<Status>('/api/status/').then(setLive, () => undefined);
  }, [get, step]);

  // The step is saved before the move, so a restart resumes in place.
  const go = useCallback(
    (next: Step) => {
      void post('/api/first-run/', { step: next }).catch(() => undefined).finally(() => setStep(next));
    },
    [post],
  );
  const finish = useCallback(async () => {
    if (once.current) return;
    once.current = true;
    try {
      await post('/api/first-run/', { step: 'done' });
      router.replace('/');
    } catch {
      once.current = false;
    }
  }, [post, router]);

  return (
    <main className="mx-auto flex w-full max-w-[960px] flex-1 flex-col gap-6 px-6 py-4 md:px-8">
      <StartTopBar page={pageOf(step)} />
      <div className="flex flex-col gap-4">
        {(step === 'source' || step === 'starters') && <SourceScreen starters={step === 'starters'} go={go} />}
        {step === 'ai' && <AiScreen status={live} go={go} />}
        {step === 'profile' && <ProfileScreen status={live} go={go} />}
        {step === 'login' && <LoginScreen finish={finish} />}
      </div>
    </main>
  );
}
