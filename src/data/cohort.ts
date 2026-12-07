import { BATCHES } from './schemes';
import type { CohortStudent } from '../types';

/** Deterministic PRNG so the synthetic cohort is identical on every load. */
function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const FIRST = [
  'Ardra', 'Karthik', 'Meera', 'Rohan', 'Devika', 'Nikhil', 'Sana', 'Vishnu', 'Anjali', 'Pranav', 'Fathima', 'Siddharth',
  'Nandana', 'Rahul', 'Aiswarya', 'Gokul', 'Shreya', 'Naveen', 'Dev', 'Kavya', 'Aravind', 'Riya', 'Manoj', 'Lakshmi',
  'Nihal', 'Diya', 'Vivek', 'Sneha', 'Adith', 'Reshma', 'Varun', 'Gayathri', 'Pranav', 'Nithya', 'Ashwin', 'Haritha',
];
const LAST = [
  'Nair', 'Menon', 'Krishnan', 'Joseph', 'Pillai', 'Varghese', 'Kumar', 'Suresh', 'Rajan', 'Antony', 'Mohan', 'Das',
  'Sreekumar', 'Ali', 'Chacko', 'Nambiar', 'Thomas', 'Kuriakose', 'Raj', 'Babu',
];

function normal(rand: () => number, mean: number, sd: number): number {
  const u = Math.max(1e-9, rand());
  const v = Math.max(1e-9, rand());
  return mean + sd * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

/**
 * Synthetic cohort used only for impact simulation. These are not real students.
 */
export function generateCohort(perBatch = 40): CohortStudent[] {
  const out: CohortStudent[] = [];
  BATCHES.filter((b) => b.status !== 'alumni').forEach((batch, bi) => {
    const rand = mulberry32(1000 + bi * 77);
    for (let i = 0; i < perBatch; i++) {
      const semester = batch.currentSemester;
      const attendance = Math.round(Math.min(98, Math.max(45, normal(rand, 79, 8.5))));
      // Promotion clauses test credits earned during the current year, not cumulative credits.
      const creditsEarned = Math.round(Math.min(30, Math.max(6, normal(rand, 23, 3.2))));
      const r = rand();
      const backlogs = r < 0.55 ? 0 : r < 0.8 ? 1 : r < 0.92 ? 2 : r < 0.97 ? 3 : 4 + Math.floor(rand() * 2);
      const t = rand();
      const daysBeforeCommencement = t < 0.7 ? 8 + Math.floor(rand() * 5) : t < 0.9 ? 2 + Math.floor(rand() * 5) : -(1 + Math.floor(rand() * 8));
      out.push({
        id: `${batch.id}-S${String(i + 1).padStart(2, '0')}`,
        name: `${FIRST[Math.floor(rand() * FIRST.length)]} ${LAST[Math.floor(rand() * LAST.length)]}`,
        batchId: batch.id,
        semester,
        attendance,
        creditsEarned,
        creditsRegistered: Math.min(30, creditsEarned + Math.floor(rand() * 3)),
        backlogs,
        feePaid: rand() < 0.93,
        daysBeforeCommencement,
        cgpa: Number(Math.min(10, Math.max(5, normal(rand, 7.4, 0.8))).toFixed(2)),
      });
    }
  });
  return out;
}

export const COHORT: CohortStudent[] = generateCohort(40);
