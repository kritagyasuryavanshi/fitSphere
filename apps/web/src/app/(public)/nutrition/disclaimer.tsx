/** Shown on every nutrition page (docs/plans/new-user-path.md, section 4). */
export function NutritionDisclaimer({ className = 'max-w-[760px]' }: { className?: string }) {
  return (
    <p role="note" className={`m-0 ${className} border-l-4 border-ink bg-mist p-4 text-[15px] text-ink-soft rounded-card`}>
      Not medical advice. With kidney disease, diabetes or pregnancy, or a history of eating problems, ask a doctor first. FitSphere gives no meal plans and no calorie targets.
    </p>
  );
}
