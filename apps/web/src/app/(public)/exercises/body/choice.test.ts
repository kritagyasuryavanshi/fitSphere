import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { exercises, muscleGroups, muscleParts } from '../../../../lib/exercises';
import type { BodyMuscle } from './body-view';
import { choose } from './choice';

// The names in the shipped model: the first chunk of a .glb is JSON.
const glb = readFileSync('public/models/body.glb');
const json = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)).toString()) as { nodes: { extras?: Partial<BodyMuscle> }[] };
const model = json.nodes.flatMap(({ extras }) => (extras?.label ? [{ label: extras.label, group: extras.group ?? null }] : []));
const groups = muscleGroups(exercises());
const parts = muscleParts(exercises());
const from = (q: string, m = model) => choose(new URLSearchParams(q), groups, parts, m);

describe('choose', () => {
  it('returns to every muscle of the model from its URL', () => {
    expect(new Set(model.map((m) => m.label)).size).toBeGreaterThan(50);
    for (const m of model) {
      const c = from(new URLSearchParams({ ...(m.group && { muscle: m.group }), part: m.label }).toString());
      expect([c.label, c.muscle], m.label).toEqual([m.label, m.group]);
    }
  });

  it('knows every part with exercises on the model, in the same muscle', () => {
    for (const name of Object.keys(parts)) expect(model.find((m) => m.label === name)?.group, name).toBe(from(`part=${encodeURIComponent(name)}`).muscle);
  });

  it('shows the whole muscle until the model has loaded', () => {
    expect(from('muscle=chest&part=Deep+chest', [])).toMatchObject({ muscle: 'chest', label: null });
  });

  it('ignores unknown values, and lets the part win over another muscle', () => {
    expect(from('muscle=wings&part=toString&layer=9')).toMatchObject({ muscle: null, label: null, layer: null });
    expect(from('muscle=glutes&part=Upper+chest&layer=0')).toMatchObject({ muscle: 'chest', label: 'Upper chest', layer: 0 });
  });

  it('turns to the side that shows the muscle', () => {
    for (const p of ['Rhomboids', 'Rear delt', 'Behind the knee', 'Achilles tendon']) expect(from(`part=${p}`).side, p).toBe('back');
    for (const p of ['Upper chest', 'Shins', 'Throat']) expect(from(`part=${p}`).side, p).toBe('front');
  });
});
