import { connection } from 'next/server';
import { db } from './db';

/** Whether athletes can hire on FitSphere now: the same switch the database checks. */
export async function hiringOpen(): Promise<boolean> {
  await connection();
  const { data, error } = await db().rpc('marketplace_open');
  if (error) throw error;
  return data;
}

/** One wording for visitors, coaches and the owner. */
export const hiringStatus = (open: boolean) => (open ? 'Hiring is open.' : 'Hiring is closed during the beta.');
