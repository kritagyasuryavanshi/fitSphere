'use client';

import { Button, Input } from '@fitsphere/ui';
import { useActionState, useState } from 'react';
import { youtubeId } from '@/lib/lesson-draft';
import { useHydrated } from '@/lib/use-hydrated';
import { FieldError } from '../../../../welcome/fields';
import type { Discipline } from '../[id]/editor';
import { saveCoachVideo } from '../actions';

export function CoachVideoForm({ disciplines, lastUsed }: { disciplines: Discipline[]; lastUsed: string }) {
  const [state, action, pending] = useActionState(saveCoachVideo, {});
  const hydrated = useHydrated();
  const [link, setLink] = useState('');
  // Kept here: a form action clears plain fields, and a refused save must not lose what the coach typed.
  const [title, setTitle] = useState('');
  const [discipline, setDiscipline] = useState(lastUsed);
  const categories = [...new Map(disciplines.map((d) => [d.categoryId, d.categoryName]))];
  const error = (name: string) => (state.field === name ? state.error : undefined);
  const videoId = youtubeId(link);
  const ready = !!title.trim() && !!discipline && !!videoId;

  return (
    <form action={action} noValidate className="flex max-w-[620px] flex-col gap-6">
      <div className="flex flex-col gap-1">
        <Input label="YouTube video link" name="video" value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://youtu.be/…" error={error('video')} />
        {link.trim() && !error('video') ? (
          videoId ? (
            <span className="text-[14px] font-medium text-success">Video found</span>
          ) : (
            <FieldError id="video-hint">This is not a YouTube link. Paste the link from the Share button.</FieldError>
          )
        ) : null}
        <p className="m-0 text-[14px] text-muted">Set the video to Unlisted on YouTube to keep it out of search there. A Private video does not play here.</p>
      </div>
      <Input label="Title" name="title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} placeholder="Slip and counter, my way" error={error('title')} />
      <label className="flex flex-col gap-2 text-[15px] font-medium">
        What it trains
        <select name="discipline" value={discipline} onChange={(e) => setDiscipline(e.target.value)} className="min-h-12 rounded-xl border border-line-strong bg-paper px-3 text-[16px] font-normal">
          <option value="">Choose one</option>
          {categories.map(([id, name]) => (
            <optgroup key={id} label={name}>
              {disciplines
                .filter((d) => d.categoryId === id)
                .map((d) => (
                  <option key={d.id} value={d.id}>
                    {name} · {d.name}
                  </option>
                ))}
            </optgroup>
          ))}
        </select>
      </label>
      {state.error && !['video', 'title'].includes(state.field ?? '') ? <FieldError id="form-error">{state.error}</FieldError> : null}
      <Button type="submit" disabled={!hydrated || pending || !ready} className="self-start">
        {pending ? 'Saving' : 'Save for my athletes'}
      </Button>
      <p className="m-0 text-[14px] text-muted">
        FitSphere does not review this video first. Show only yourself, or people who agreed to be filmed. Athletes can report a video, and FitSphere can remove it.
      </p>
    </form>
  );
}
