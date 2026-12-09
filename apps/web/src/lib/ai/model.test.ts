import { describe, expect, it } from 'vitest';
import { fakeModel } from './answer';
import { aiModel } from './model';

const env = (e: Record<string, string>) => e as unknown as NodeJS.ProcessEnv;

describe('the AI model choice', () => {
  it('is off unless set up, so production never runs the fake or a missing key', () => {
    expect(aiModel(env({}))).toBeNull();
    expect(aiModel(env({ AI_PROVIDER: 'claude' }))).toBeNull();
    expect(aiModel(env({ AI_PROVIDER: 'fake' }))).toBeNull();
    expect(aiModel(env({ AI_PROVIDER: 'fake', VERCEL_ENV: 'production', E2E_AUTH_CONFIRM: '1' }))).toBeNull();
  });
  it('runs the fake only outside production', () => {
    expect(aiModel(env({ AI_PROVIDER: 'fake', E2E_AUTH_CONFIRM: '1' }))).toBe(fakeModel);
    expect(aiModel(env({ AI_PROVIDER: 'fake', VERCEL_ENV: 'preview' }))).toBe(fakeModel);
  });
  it('uses Gemini (free tier) wherever the owner turns it on with a key, as a minimal model (D1, new-user path M5)', () => {
    for (const extra of [{ E2E_AUTH_CONFIRM: '1' }, { VERCEL_ENV: 'preview' }, { VERCEL_ENV: 'production' }, {}] as Record<string, string>[]) {
      const m = aiModel(env({ AI_PROVIDER: 'gemini', GEMINI_API_KEY: 'g', ...extra }));
      expect(m?.minimal).toBe(true);
    }
    expect(aiModel(env({ AI_PROVIDER: 'gemini', E2E_AUTH_CONFIRM: '1' }))).toBeNull();
  });

  it('uses Claude with a key', () => {
    const m = aiModel(env({ AI_PROVIDER: 'claude', ANTHROPIC_API_KEY: 'sk-test' }));
    expect(m).not.toBeNull();
    expect(m).not.toBe(fakeModel);
  });
});
