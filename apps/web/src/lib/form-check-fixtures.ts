// Stored test clips: the pose points an admin saved from a real check, with the faults they labelled. No video.
// Tests only: it reads the folder from disk, so never import it from app code.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { analyse, type Frame, type Movement } from './form-check';

export type Label = 'present' | 'absent' | 'unsure';
/** One saved clip (schema 1). final: held out, never used to tune the rules. subtle: the fault is small on purpose. */
export type Fixture = {
  schema: 1;
  movement: Movement;
  view: 'side' | 'front';
  aspect: number;
  model: string;
  checkerVersion: string;
  frames: Frame[];
  labels: { kind: 'good' | 'bad'; subtle: boolean; final: boolean; faults: Record<string, Label> };
  synthetic?: true;
};

const DIR = join(__dirname, '__fixtures__', 'form-check');

export function loadFixtures(dir = DIR): { name: string; fixture: Fixture }[] {
  return readdirSync(dir)
    .filter((f) => f.endsWith('.json'))
    .map((name) => ({ name, fixture: JSON.parse(readFileSync(join(dir, name), 'utf8')) as Fixture }));
}

/**
 * The faults labelled present that the check praised: false praise, the one failure a test must catch. A fault it stayed silent on,
 * or a clip it could not read, is not praise (the Form Check Lab counts those). Unsure labels are skipped.
 */
export function fixtureMisses(f: Fixture): string[] {
  const r = analyse(f.movement, f.frames, f.aspect);
  if ('error' in r) return [];
  return Object.entries(f.labels.faults)
    .filter(([label, v]) => v === 'present' && r.findings.some((x) => x.ok && x.text.split(':')[0] === label))
    .map(([label]) => label);
}
