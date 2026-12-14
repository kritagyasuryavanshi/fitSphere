import { admin } from './helpers';

// The 5 boxing movement cards start in review (20270102000000_movement_cards.sql). Most tests need them published, as
// after the owner approves them, so publish them once before the run. A test that needs a card in review makes its own.
export default async function globalSetup() {
  const { error } = await admin()
    .from('content_items')
    .update({ status: 'published', published_at: new Date().toISOString() })
    .in('slug', ['stance', 'guard', 'jab', 'cross', 'slip'])
    .eq('status', 'in_review');
  if (error) throw error;
  // The bucket for uploaded coach videos (playwright.config.ts). It stays between runs.
  const bucket = await admin().storage.createBucket('coach-videos-test', { public: false });
  if (bucket.error && !/exist/i.test(bucket.error.message)) throw bucket.error;
}
