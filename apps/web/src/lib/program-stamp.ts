/**
 * What the builder loaded: the draft, its name, summary, weeks and session ids. A draft save rewrites every session
 * with new ids, so any save changes the stamp. A save whose stamp no longer matches came from a stale tab and is
 * refused, so it cannot overwrite the other save or publish it.
 * shortcut: checked in the server action, not in save_program_draft, so two saves in the same split second can still
 * both pass; move the check into the database function if coaches ever share a program.
 */
export const draftStamp = (d: { draftId: string | undefined; title: string; summary: string | null; weeks: number; sessionIds: string[] }) =>
  JSON.stringify([d.draftId ?? null, d.title, d.summary ?? '', d.weeks, [...d.sessionIds].sort()]);
