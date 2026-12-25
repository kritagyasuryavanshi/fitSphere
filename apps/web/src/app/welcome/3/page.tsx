import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { AuthShell } from '../../auth-shell';
import { signUpUser } from '../guard';
import { consentValue, strengthSports } from '../options';
import { StepThreeForm } from './step-three-form';

export const metadata: Metadata = { title: 'Your training goal · FitSphere' };

async function Form() {
  const { supabase, userId, sports, answers, stepTwoDone } = await signUpUser();
  // Only people who chose Gym or S&C see this step. Others reach it only by Back from step 4, so go back once more.
  if (!stepTwoDone || !sports.some((s) => strengthSports.includes(s))) redirect('/welcome/2');
  const [{ data: metric }, { data: consent }] = await Promise.all([
    supabase.from('body_metrics').select('weight_kg, height_cm').eq('user_id', userId).order('measured_at', { ascending: false }).limit(1).maybeSingle(),
    supabase.from('consents').select('granted').eq('user_id', userId).eq('purpose', 'ai_body_metrics').order('created_at', { ascending: false }).limit(1).maybeSingle(),
  ]);
  const strength = strengthSports.map((s) => answers[s]).find((a) => a?.goal) ?? {};
  const saved = {
    goal: String(strength.goal ?? ''),
    place: String(strength.place ?? ''),
    lifting: String(strength.lifting ?? ''),
    weight: metric?.weight_kg != null ? String(metric.weight_kg) : '',
    height: metric?.height_cm != null ? String(metric.height_cm) : '',
    aiConsent: consentValue(consent?.granted),
  };
  // Keyed on the saved answers: Next keeps a visited step mounted, and a reused radio ignores a new defaultChecked.
  return <StepThreeForm key={JSON.stringify(saved)} saved={saved} />;
}

export default function StepThreePage() {
  return (
    <AuthShell
      back={{ href: '/welcome/2', label: 'Back' }}
      slogan="Train with a reason."
      step={{ now: 3, of: 4 }}
    >
      <Suspense fallback={null}>
        <Form />
      </Suspense>
    </AuthShell>
  );
}
