import type { Discipline } from '@/app/(coach)/coach/lessons/[id]/editor';
import type { supabaseServer } from './supabase/server';

/** Every discipline of a live sport, in the order the sports and disciplines show. */
export async function disciplineOptions(supabase: Awaited<ReturnType<typeof supabaseServer>>): Promise<Discipline[]> {
  const { data, error } = await supabase
    .from('disciplines')
    .select('id, name, sort, category_id, categories!inner(name, sort, is_live, uses_supports, uses_muscles)')
    .eq('categories.is_live', true);
  if (error) throw error;
  return data
    .sort((a, b) => a.categories.sort - b.categories.sort || a.sort - b.sort)
    .map((d) => ({ id: d.id, name: d.name, categoryId: d.category_id, categoryName: d.categories.name, usesSupports: d.categories.uses_supports, usesMuscles: d.categories.uses_muscles }));
}
