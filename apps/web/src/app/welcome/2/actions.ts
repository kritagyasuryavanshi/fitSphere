'use server';

import { redirect } from 'next/navigation';
import { signUpUser } from '../guard';
import { AI_NOTES_NOTICE, boxingExperience, boxingWants, equipment, pick, savedAnswers, strengthSports, trainingDays, trainingMinutes, yesNo } from '../options';
import { ASK_AI_VISIBLE } from '@/lib/athlete-links';

export type StepTwoValues = { experience: string; wants: string[]; days: string; minutes: string; equipment: string[]; injuries: string; aiConsent: string };
export type StepTwoState = { values?: StepTwoValues; errors?: { experience?: string; days?: string; injuries?: string; aiConsent?: string; form?: string } };

export async function saveStepTwo(_prev: StepTwoState, formData: FormData): Promise<StepTwoState> {
  const { supabase, sports, answers } = await signUpUser();
  const values: StepTwoValues = {
    experience: String(formData.get('experience') ?? ''),
    wants: formData.getAll('wants').map(String),
    days: String(formData.get('days') ?? ''),
    minutes: String(formData.get('minutes') ?? ''),
    equipment: formData.getAll('equipment').map(String),
    // Browsers send line breaks as CRLF; count them as one character.
    injuries: String(formData.get('injuries') ?? '').replace(/\r\n/g, '\n'),
    aiConsent: String(formData.get('ai_consent') ?? ''),
  };
  const boxing = sports.includes('boxing');

  const errors: StepTwoState['errors'] = {};
  if (boxing && !pick(boxingExperience, [values.experience]).length) errors.experience = 'Pick your boxing experience';
  if (!pick(trainingDays, [values.days]).length) errors.days = 'Pick how many days a week you can train';
  if (values.injuries.trim().length > 500) errors.injuries = 'Keep this under 500 characters';
  if (ASK_AI_VISIBLE && !pick(yesNo, [values.aiConsent]).length) errors.aiConsent = 'Choose yes or no';
  if (Object.keys(errors).length) return { values, errors };

  // The time per session has no column of its own, so it sits with each sport's answers, next to what step 3 saved.
  const [minutes] = pick(trainingMinutes, [values.minutes]).filter((m) => m !== 'any');
  const sportAnswers = Object.fromEntries(
    sports.map((sport) => {
      const kept = savedAnswers(answers[sport]);
      delete kept.minutes;
      const own = sport === 'boxing' ? { experience: values.experience, wants: pick(boxingWants, values.wants) } : {};
      return [sport, { ...kept, ...own, ...(minutes ? { minutes } : {}) }];
    }),
  );

  // One call, one transaction: basics, the consent answer and the sport answers save together or not at all.
  const { error } = await supabase.rpc('save_training_basics', {
    days: Number(values.days),
    equipment: pick(equipment, values.equipment),
    injury_notes: values.injuries,
    ai_consent: ASK_AI_VISIBLE && values.aiConsent === 'yes',
    notice: AI_NOTES_NOTICE,
    sport_answers: sportAnswers,
  });
  if (error) return { values, errors: { form: 'We could not save this. Try again.' } };

  redirect(sports.some((s) => strengthSports.includes(s)) ?'/welcome/3' : '/welcome/4');
}
