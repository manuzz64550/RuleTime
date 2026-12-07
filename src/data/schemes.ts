import type { Batch, Scheme } from '../types';

/**
 * SYNTHETIC DEMO DATASET
 * Every scheme, document, clause number and threshold below is fictional and exists
 * only to demonstrate the reasoning engine. Nothing here is an official regulation
 * of APJ Abdul Kalam Technological University or any other institution.
 */

export const TODAY = '2026-12-02';

export const SCHEMES: Scheme[] = [
  {
    id: 'SCHEME-2019',
    code: '2019',
    name: 'B.Tech Scheme 2019',
    effectiveFrom: '2019-07-01',
    effectiveTo: '2024-06-30',
    admissionYears: [2019, 2020],
    description: 'Synthetic scheme applicable to 2019 and 2020 admission batches.',
  },
  {
    id: 'SCHEME-2021',
    code: '2021',
    name: 'B.Tech Scheme 2021',
    effectiveFrom: '2021-07-01',
    effectiveTo: null,
    admissionYears: [2021, 2022, 2023],
    description: 'Synthetic scheme applicable to 2021, 2022 and 2023 admission batches.',
  },
  {
    id: 'SCHEME-2024',
    code: '2024',
    name: 'B.Tech Scheme 2024',
    effectiveFrom: '2024-07-01',
    effectiveTo: null,
    admissionYears: [2024, 2025, 2026],
    description: 'Synthetic scheme applicable to 2024, 2025 and 2026 admission batches.',
  },
];

export const BATCHES: Batch[] = [
  { id: 'B19-CSE', label: 'B.Tech CSE · 2019 admission', shortLabel: 'CSE 2019', admissionYear: 2019, schemeId: 'SCHEME-2019', branch: 'CSE', status: 'alumni', currentSemester: 8, size: 118 },
  { id: 'B20-CSE', label: 'B.Tech CSE · 2020 admission', shortLabel: 'CSE 2020', admissionYear: 2020, schemeId: 'SCHEME-2019', branch: 'CSE', status: 'alumni', currentSemester: 8, size: 124 },
  { id: 'B20-ECE', label: 'B.Tech ECE · 2020 admission', shortLabel: 'ECE 2020', admissionYear: 2020, schemeId: 'SCHEME-2019', branch: 'ECE', status: 'alumni', currentSemester: 8, size: 96 },
  { id: 'B21-CSE', label: 'B.Tech CSE · 2021 admission', shortLabel: 'CSE 2021', admissionYear: 2021, schemeId: 'SCHEME-2021', branch: 'CSE', status: 'alumni', currentSemester: 8, size: 130 },
  { id: 'B22-CSE', label: 'B.Tech CSE · 2022 admission', shortLabel: 'CSE 2022', admissionYear: 2022, schemeId: 'SCHEME-2021', branch: 'CSE', status: 'graduating', currentSemester: 8, size: 126 },
  { id: 'B22-ECE', label: 'B.Tech ECE · 2022 admission', shortLabel: 'ECE 2022', admissionYear: 2022, schemeId: 'SCHEME-2021', branch: 'ECE', status: 'graduating', currentSemester: 8, size: 92 },
  { id: 'B23-CSE', label: 'B.Tech CSE · 2023 admission', shortLabel: 'CSE 2023', admissionYear: 2023, schemeId: 'SCHEME-2021', branch: 'CSE', status: 'active', currentSemester: 7, size: 132 },
  { id: 'B23-ECE', label: 'B.Tech ECE · 2023 admission', shortLabel: 'ECE 2023', admissionYear: 2023, schemeId: 'SCHEME-2021', branch: 'ECE', status: 'active', currentSemester: 7, size: 98 },
  { id: 'B24-CSE', label: 'B.Tech CSE · 2024 admission', shortLabel: 'CSE 2024', admissionYear: 2024, schemeId: 'SCHEME-2024', branch: 'CSE', status: 'active', currentSemester: 5, size: 140 },
  { id: 'B24-ECE', label: 'B.Tech ECE · 2024 admission', shortLabel: 'ECE 2024', admissionYear: 2024, schemeId: 'SCHEME-2024', branch: 'ECE', status: 'active', currentSemester: 5, size: 104 },
  { id: 'B25-CSE', label: 'B.Tech CSE · 2025 admission', shortLabel: 'CSE 2025', admissionYear: 2025, schemeId: 'SCHEME-2024', branch: 'CSE', status: 'active', currentSemester: 3, size: 136 },
  { id: 'B26-CSE', label: 'B.Tech CSE · 2026 admission', shortLabel: 'CSE 2026', admissionYear: 2026, schemeId: 'SCHEME-2024', branch: 'CSE', status: 'active', currentSemester: 1, size: 128 },
];

export const schemeMap = Object.fromEntries(SCHEMES.map((s) => [s.id, s])) as Record<string, Scheme>;
export const batchMap = Object.fromEntries(BATCHES.map((b) => [b.id, b])) as Record<string, Batch>;
