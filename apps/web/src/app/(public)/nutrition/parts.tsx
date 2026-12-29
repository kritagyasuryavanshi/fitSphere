'use client';

import { Button } from '@fitsphere/ui';
import { useCallback, useId, useState, type ComponentProps, type ReactNode } from 'react';
import type { LogFood } from '@/lib/log-foods';
import { partLabels, type Food, type Part } from '@/lib/nutrition-plate';

export const panel = 'rounded-card border border-line bg-paper p-4 md:p-5';
export const summary = 'flex min-h-11 cursor-pointer items-center text-[15px] font-medium underline underline-offset-4';
export const hint = 'm-0 text-[14px] text-muted';

const parts = Object.keys(partLabels) as Part[];

export function Select({ label, children, ...props }: ComponentProps<'select'> & { label: string }) {
  const id = useId();
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-2">
      <label htmlFor={id} className="text-[15px] font-medium">
        {label}
      </label>
      <select
        id={id}
        className="min-h-12 w-full min-w-0 rounded-xl border border-line-strong bg-paper px-3 text-[16px] text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        {...props}
      >
        {children}
      </select>
    </div>
  );
}

export function FoodOptions({ list, more = [] }: { list: readonly Food[]; more?: readonly LogFood[] }) {
  const groups = parts.map((part) => {
    const inPart = list.filter((f) => f.part === part);
    return inPart.length ? (
      <optgroup key={part} label={partLabels[part]}>
        {inPart.map((f) => (
          <option key={f.id} value={f.id}>
            {f.name}
          </option>
        ))}
      </optgroup>
    ) : null;
  });
  return (
    <>
      {groups}
      {(
        [
          ['Indian paneer foods (estimates)', more.filter((f) => !f.code)],
          ['Indian foods (UK reference)', more.filter((f) => f.code)],
        ] as const
      ).map(([label, list]) =>
        list.length ? (
          <optgroup key={label} label={label}>
            {list.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </optgroup>
        ) : null,
      )}
    </>
  );
}

/** A closed section that can leave out its long lists until it first opens. After that they stay, so choices are kept. */
export function LazyDetails({ className, title, children }: { className?: string; title: ReactNode; children: (opened: boolean) => ReactNode }) {
  const [opened, setOpened] = useState(false);
  // As a ref, it also runs when the page becomes ready, because the person can open the section before that.
  const check = useCallback((el: HTMLDetailsElement | null) => {
    if (el?.open) setOpened(true);
  }, []);
  return (
    <details ref={check} className={className} onToggle={(e) => check(e.currentTarget)}>
      <summary className={summary}>{title}</summary>
      {children(opened)}
    </details>
  );
}

/** Choose a food, then press the button. The choice is dropped if the food leaves the list. */
export function FoodPicker({ label, action, list, onPick, more = [], onPickMore, grey }: { label: string; action: string; list: readonly Food[]; onPick: (food: Food) => void; more?: readonly LogFood[]; onPickMore?: (food: LogFood) => void; grey?: boolean }) {
  const [id, setId] = useState('');
  const food = list.find((f) => f.id === id);
  const extra = more.find((f) => f.id === id);
  return (
    <div className="flex items-end gap-2">
      <Select label={label} value={food || extra ? id : ''} onChange={(e) => setId(e.target.value)}>
        <option value="">Choose a food</option>
        <FoodOptions list={list} more={more} />
      </Select>
      <Button
        size="small"
        variant={grey ? 'grey' : 'ink'}
        className="min-h-12"
        aria-disabled={!food && !extra}
        onClick={() => {
          if (food) onPick(food);
          if (extra) onPickMore?.(extra);
          setId('');
        }}
      >
        {action}
      </Button>
    </div>
  );
}

/** Chosen foods. Pressing one takes it off the list. */
export function FoodChips({ list, actionLabel, onRemove }: { list: readonly Food[]; actionLabel: (name: string) => string; onRemove: (id: string) => void }) {
  return (
    <div className="flex flex-wrap gap-2 empty:hidden">
      {list.map((f) => (
        <Button key={f.id} size="small" variant="light" aria-label={actionLabel(f.name)} onClick={() => onRemove(f.id)}>
          {f.name} <span aria-hidden="true">✕</span>
        </Button>
      ))}
    </div>
  );
}
