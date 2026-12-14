/** One figure on a dashboard's dark panel (the coach's and the owner's). */
export function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="flex flex-col gap-1 rounded-card bg-ink-soft p-4 md:p-5">
      <dt className="text-[14px] text-faint">{label}</dt>
      <dd className="m-0 font-display text-[40px] leading-none text-volt md:text-[52px]">{value}</dd>
      {hint ? <dd className="m-0 text-[14px] text-faint">{hint}</dd> : null}
    </div>
  );
}
