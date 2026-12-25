'use client';

import { Checkbox, RadioCard } from '@fitsphere/ui';
import { useActionState } from 'react';
import { Group, Pills, SubmitRow, TextArea, YesNo } from '../fields';
import { boxingExperience, boxingWants, equipment, trainingDays, trainingMinutes } from '../options';
import { saveStepTwo, type StepTwoValues } from './actions';
import { ASK_AI_VISIBLE } from '@/lib/athlete-links';

export function StepTwoForm({ boxing, saved }: { boxing: boolean; saved: StepTwoValues }) {
  const [state, action, pending] = useActionState(saveStepTwo, {});
  const errors = state.errors ?? {};
  const values = state.values ?? saved;

  return (
    <form action={action} noValidate className="flex flex-col gap-7">
      <h1 className="sr-only">Your training</h1>
      {boxing ? (
        <>
          <Group name="experience" legend="Your boxing experience" hint="We’ll start you at the right point on the skill path." error={errors.experience}>
            <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,220px),1fr))] gap-2">
              {boxingExperience.map((o) => (
                <RadioCard key={o.value} name="experience" value={o.value} label={o.label} description={o.hint} defaultChecked={values.experience === o.value} />
              ))}
            </div>
          </Group>
          <Group name="wants" legend={<>What do you want? <span className="text-[14px] font-normal text-muted">Pick any</span></>}>
            <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,200px),1fr))] gap-x-4">
              {boxingWants.map((o) => (
                <Checkbox key={o.value} name="wants" value={o.value} label={o.label} defaultChecked={values.wants.includes(o.value)} />
              ))}
            </div>
          </Group>
        </>
      ) : null}

      <Group name="days" legend="Days a week you can train" error={errors.days}>
        <Pills name="days" options={trainingDays} value={values.days} />
      </Group>

      <Group name="minutes" legend={<>Time for one session <span className="text-[14px] font-normal text-muted">Optional</span></>} hint="Warm-up and cool-down included.">
        <Pills name="minutes" options={trainingMinutes} value={values.minutes} />
      </Group>

      <Group name="equipment" legend="Equipment you have" hint="Nothing? Leave them all empty.">
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,200px),1fr))] gap-x-4">
          {equipment.map((o) => (
            <Checkbox key={o.value} name="equipment" value={o.value} label={o.label} defaultChecked={values.equipment.includes(o.value)} />
          ))}
        </div>
      </Group>

      <div className="flex flex-col gap-3">
        <TextArea
          label="Any injuries or limits we should know?"
          hint="Optional"
          name="injuries"
          rows={2}
          maxLength={500}
          placeholder="e.g. old left knee injury, avoid jumping"
          defaultValue={values.injuries}
          error={errors.injuries}
        />
        {ASK_AI_VISIBLE ? (
          <YesNo
            name="ai_consent"
            legend="Use your injury notes to personalise AI answers?"
            hint="If yes, they are sent to our AI provider outside India, without your name or contact details. You can change this any time."
            value={values.aiConsent}
            error={errors.aiConsent}
          />
        ) : null}
      </div>

      {errors.form ? (
        <p role="alert" className="m-0 text-[14px] font-medium text-danger">
          {errors.form}
        </p>
      ) : null}
      <SubmitRow note="You can change these any time." pending={pending} />
    </form>
  );
}
