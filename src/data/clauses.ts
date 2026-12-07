import type { Clause, Metric, Operator, RegulationDocument } from '../types';
import { docMap } from './documents';

type ClauseSeed = Partial<Clause> &
  Pick<Clause, 'id' | 'docId' | 'number' | 'title' | 'page' | 'text' | 'topic' | 'aspect' | 'stance'>;

const cond = (metric: Metric, operator: Operator, value: number, unit: string): Clause['condition'] => ({
  metric,
  operator,
  value,
  unit,
});

const seeds: ClauseSeed[] = [
  // ───────────── Scheme 2019 regulations ─────────────
  {
    id: 'CL-REG-2019-v1-R1.9', docId: 'REG-2019-v1', number: 'R 1.9', page: 3, topic: 'amendment-power', aspect: 'delegation', stance: 'permissive',
    title: 'Power to amend',
    text: 'The Academic Council may, by resolution, amend any provision of these regulations with prospective effect.',
    delegatesTo: ['Academic Council'],
  },
  {
    id: 'CL-REG-2019-v1-R3.1', docId: 'REG-2019-v1', number: 'R 3.1', page: 7, topic: 'registration', aspect: 'timing', stance: 'prohibitive',
    title: 'Semester registration cut-off',
    text: 'Semester registration shall be completed at least 7 days before the commencement of the semester; registration after the cut-off shall not be accepted.',
    condition: cond('days_before_commencement', '>=', 7, 'days'),
  },
  {
    id: 'CL-REG-2019-v1-R4.2', docId: 'REG-2019-v1', number: 'R 4.2', page: 9, topic: 'attendance', aspect: 'minimum-attendance', stance: 'mandatory',
    title: 'Minimum attendance for end-semester examination',
    text: 'A student shall have a minimum of 70% attendance in each course to be eligible for the end-semester examination.',
    condition: cond('attendance_pct', '>=', 70, '%'),
  },
  {
    id: 'CL-REG-2019-v1-R4.5', docId: 'REG-2019-v1', number: 'R 4.5', page: 10, topic: 'condonation', aspect: 'shortfall-limit', stance: 'permissive',
    title: 'Condonation of attendance shortage',
    text: 'Shortage of attendance up to 10% may be condoned by the Principal on medical grounds.',
    condition: cond('condonation_pct', '<=', 10, '%'),
  },
  {
    id: 'CL-REG-2019-v1-R6.1', docId: 'REG-2019-v1', number: 'R 6.1', page: 14, topic: 'promotion', aspect: 'credit-requirement', stance: 'mandatory',
    title: 'Promotion to the next academic year',
    text: 'A student shall be promoted to the next academic year if he/she has earned at least 20 credits during the current year.',
    condition: cond('credits_earned', '>=', 20, 'credits'),
  },
  {
    id: 'CL-REG-2019-v1-R7.3', docId: 'REG-2019-v1', number: 'R 7.3', page: 17, topic: 'backlogs', aspect: 'registration-limit', stance: 'prohibitive',
    title: 'Backlog limit for semester registration',
    text: 'A student with more than 5 outstanding backlogs shall not be permitted to register for the next semester.',
    condition: cond('backlog_count', '<=', 5, 'backlogs'),
  },
  {
    id: 'CL-REG-2019-v1-R9.1', docId: 'REG-2019-v1', number: 'R 9.1', page: 21, topic: 'revaluation', aspect: 'application-window', stance: 'mandatory',
    title: 'Revaluation application window',
    text: 'An application for revaluation shall be submitted within 5 days of the publication of results.',
    condition: cond('days_window', '<=', 5, 'days'),
  },
  {
    id: 'CL-REG-2019-v1-A1-R4.2', docId: 'REG-2019-v1-A1', number: 'R 4.2', page: 1, topic: 'attendance', aspect: 'minimum-attendance', stance: 'mandatory',
    title: 'Minimum attendance (amended)',
    text: 'In partial modification of R 4.2, the minimum attendance for the end-semester examination shall be 75%.',
    condition: cond('attendance_pct', '>=', 75, '%'),
    amends: 'CL-REG-2019-v1-R4.2',
  },
  {
    id: 'CL-TRN-2023-01-T2.1', docId: 'TRN-2023-01', number: 'T 2.1', page: 2, topic: 'attendance', aspect: 'minimum-attendance', stance: 'mandatory',
    title: 'Transitional attendance relaxation',
    text: 'Notwithstanding anything contained in R 4.2 as amended, students of the 2019 and 2020 admission batches in semesters 7 and 8 shall be permitted to appear for the end-semester examination with 65% attendance.',
    condition: cond('attendance_pct', '>=', 65, '%'),
    exempts: ['CL-REG-2019-v1-A1-R4.2', 'CL-REG-2019-v1-R4.2'],
    references: ['CL-REG-2019-v1-A1-R4.2'],
    scope: { schemes: ['SCHEME-2019'], batches: ['B19-CSE', 'B20-CSE', 'B20-ECE'], semesters: [7, 8] },
  },

  // ───────────── Scheme 2021 regulations (v1) ─────────────
  {
    id: 'CL-REG-2021-v1-R1.9', docId: 'REG-2021-v1', number: 'R 1.9', page: 3, topic: 'amendment-power', aspect: 'delegation', stance: 'permissive',
    title: 'Power to amend',
    text: 'The Academic Council may, by resolution, amend any provision of these regulations with prospective effect.',
    delegatesTo: ['Academic Council'],
  },
  {
    id: 'CL-REG-2021-v1-R3.1', docId: 'REG-2021-v1', number: 'R 3.1', page: 7, topic: 'registration', aspect: 'timing', stance: 'prohibitive',
    title: 'Semester registration cut-off',
    text: 'Semester registration shall be completed at least 7 days before the commencement of the semester; registration after the cut-off shall not be accepted.',
    condition: cond('days_before_commencement', '>=', 7, 'days'),
  },
  {
    id: 'CL-REG-2021-v1-R3.2', docId: 'REG-2021-v1', number: 'R 3.2', page: 8, topic: 'registration', aspect: 'fee', stance: 'mandatory',
    title: 'Fee payment before registration',
    text: 'Registration shall be completed only after payment of the prescribed fee.',
    condition: cond('fee_paid', '>=', 1, 'flag'),
  },
  {
    id: 'CL-REG-2021-v1-R4.2', docId: 'REG-2021-v1', number: 'R 4.2', page: 9, topic: 'attendance', aspect: 'minimum-attendance', stance: 'mandatory',
    title: 'Minimum attendance for end-semester examination',
    text: 'A student shall have a minimum of 75% attendance in each course to be eligible for the end-semester examination.',
    condition: cond('attendance_pct', '>=', 75, '%'),
  },
  {
    id: 'CL-REG-2021-v1-R4.5', docId: 'REG-2021-v1', number: 'R 4.5', page: 10, topic: 'condonation', aspect: 'shortfall-limit', stance: 'permissive',
    title: 'Condonation of attendance shortage',
    text: 'Shortage of attendance up to 10% may be condoned by the Principal on medical grounds.',
    condition: cond('condonation_pct', '<=', 10, '%'),
  },
  {
    id: 'CL-REG-2021-v1-R6.1', docId: 'REG-2021-v1', number: 'R 6.1', page: 14, topic: 'promotion', aspect: 'credit-requirement', stance: 'mandatory',
    title: 'Promotion to the next academic year',
    text: 'A student shall be promoted to the next academic year if he/she has earned at least 24 credits during the current year.',
    condition: cond('credits_earned', '>=', 24, 'credits'),
  },
  {
    id: 'CL-REG-2021-v1-R7.3', docId: 'REG-2021-v1', number: 'R 7.3', page: 17, topic: 'backlogs', aspect: 'registration-limit', stance: 'prohibitive',
    title: 'Backlog limit for semester registration',
    text: 'A student with more than 5 outstanding backlogs shall not be permitted to register for the next semester.',
    condition: cond('backlog_count', '<=', 5, 'backlogs'),
  },
  {
    id: 'CL-REG-2021-v1-R9.1', docId: 'REG-2021-v1', number: 'R 9.1', page: 21, topic: 'revaluation', aspect: 'application-window', stance: 'mandatory',
    title: 'Revaluation application window',
    text: 'An application for revaluation shall be submitted within 7 days of the publication of results.',
    condition: cond('days_window', '<=', 7, 'days'),
  },
  {
    id: 'CL-REG-2021-v1-A1-R6.1', docId: 'REG-2021-v1-A1', number: 'R 6.1', page: 1, topic: 'promotion', aspect: 'credit-requirement', stance: 'mandatory',
    title: 'Promotion credits (amended)',
    text: 'In modification of R 6.1, a student shall be promoted to the next academic year if he/she has earned at least 22 credits during the current year.',
    condition: cond('credits_earned', '>=', 22, 'credits'),
    amends: 'CL-REG-2021-v1-R6.1',
  },
  {
    id: 'CL-REG-2021-v1-A2-R4.2', docId: 'REG-2021-v1-A2', number: 'R 4.2', page: 1, topic: 'attendance', aspect: 'minimum-attendance', stance: 'mandatory',
    title: 'Minimum attendance for CSE programmes',
    text: 'The minimum attendance for B.Tech Computer Science and Engineering programmes shall be 85% for semesters 3 to 8.',
    condition: cond('attendance_pct', '>=', 85, '%'),
    amends: 'CL-REG-2021-v1-R4.2',
    scope: { schemes: ['SCHEME-2021'], branches: ['CSE'], semesters: [3, 8] },
  },

  // ───────────── Scheme 2021 consolidated v2 ─────────────
  {
    id: 'CL-REG-2021-v2-R1.9', docId: 'REG-2021-v2', number: 'R 1.9', page: 3, topic: 'amendment-power', aspect: 'delegation', stance: 'permissive',
    title: 'Power to amend',
    text: 'The Academic Council may, by resolution, amend any provision of these regulations with prospective effect.',
    delegatesTo: ['Academic Council'],
  },
  {
    id: 'CL-REG-2021-v2-R3.1', docId: 'REG-2021-v2', number: 'R 3.1', page: 7, topic: 'registration', aspect: 'timing', stance: 'prohibitive',
    title: 'Semester registration cut-off',
    text: 'Semester registration shall be completed at least 7 days before the commencement of the semester; registration after the cut-off shall not be accepted.',
    condition: cond('days_before_commencement', '>=', 7, 'days'),
    supersedes: 'CL-REG-2021-v1-R3.1',
  },
  {
    id: 'CL-REG-2021-v2-R3.2', docId: 'REG-2021-v2', number: 'R 3.2', page: 8, topic: 'registration', aspect: 'fee', stance: 'mandatory',
    title: 'Fee payment before registration',
    text: 'Registration shall be completed only after payment of the prescribed fee.',
    condition: cond('fee_paid', '>=', 1, 'flag'),
    supersedes: 'CL-REG-2021-v1-R3.2',
  },
  {
    id: 'CL-REG-2021-v2-R4.2', docId: 'REG-2021-v2', number: 'R 4.2', page: 10, topic: 'attendance', aspect: 'minimum-attendance', stance: 'mandatory',
    title: 'Minimum attendance for end-semester examination',
    text: 'A student shall have a minimum of 75% attendance in each course to be eligible for the end-semester examination.',
    condition: cond('attendance_pct', '>=', 75, '%'),
    supersedes: 'CL-REG-2021-v1-R4.2',
  },
  {
    id: 'CL-REG-2021-v2-R4.5', docId: 'REG-2021-v2', number: 'R 4.5', page: 11, topic: 'condonation', aspect: 'shortfall-limit', stance: 'permissive',
    title: 'Condonation of attendance shortage',
    text: 'Shortage of attendance up to 10% may be condoned by the Principal on medical grounds.',
    condition: cond('condonation_pct', '<=', 10, '%'),
    supersedes: 'CL-REG-2021-v1-R4.5',
  },
  {
    id: 'CL-REG-2021-v2-R6.1', docId: 'REG-2021-v2', number: 'R 6.1', page: 15, topic: 'promotion', aspect: 'credit-requirement', stance: 'mandatory',
    title: 'Promotion to the next academic year',
    text: 'A student shall be promoted to the next academic year if he/she has earned at least 22 credits during the current year.',
    condition: cond('credits_earned', '>=', 22, 'credits'),
    supersedes: 'CL-REG-2021-v1-A1-R6.1',
  },
  {
    id: 'CL-REG-2021-v2-R7.3', docId: 'REG-2021-v2', number: 'R 7.3', page: 18, topic: 'backlogs', aspect: 'registration-limit', stance: 'prohibitive',
    title: 'Backlog limit for semester registration',
    text: 'A student with more than 4 outstanding backlogs shall not be permitted to register for the next semester.',
    condition: cond('backlog_count', '<=', 4, 'backlogs'),
    supersedes: 'CL-REG-2021-v1-R7.3',
  },
  {
    id: 'CL-REG-2021-v2-R9.1', docId: 'REG-2021-v2', number: 'R 9.1', page: 22, topic: 'revaluation', aspect: 'application-window', stance: 'mandatory',
    title: 'Revaluation application window',
    text: 'An application for revaluation shall be submitted within 7 days of the publication of results.',
    condition: cond('days_window', '<=', 7, 'days'),
    supersedes: 'CL-REG-2021-v1-R9.1',
  },
  {
    id: 'CL-REG-2021-v2-R10.2', docId: 'REG-2021-v2', number: 'R 10.2', page: 25, topic: 'supplementary', aspect: 'grade-improvement', stance: 'permissive',
    title: 'Grade improvement through supplementary examination',
    text: 'A student may register for a supplementary examination in a course already passed, for grade improvement.',
  },
  {
    id: 'CL-REG-2021-v2-A1-R6.1', docId: 'REG-2021-v2-A1', number: 'R 6.1', page: 1, topic: 'promotion', aspect: 'credit-requirement', stance: 'mandatory',
    title: 'Promotion credits (proposed amendment)',
    text: 'In modification of R 6.1, promotion to the next academic year requires at least 26 credits earned during the current year.',
    condition: cond('credits_earned', '>=', 26, 'credits'),
    amends: 'CL-REG-2021-v2-R6.1',
    status: 'pending',
    verification: 'unverified',
    origin: 'proposal',
  },

  // ───────────── Scheme 2024 regulations ─────────────
  {
    id: 'CL-REG-2024-v1-R1.9', docId: 'REG-2024-v1', number: 'R 1.9', page: 3, topic: 'amendment-power', aspect: 'delegation', stance: 'permissive',
    title: 'Power to amend',
    text: 'The Academic Council may, by resolution, amend any provision of these regulations with prospective effect.',
    delegatesTo: ['Academic Council'],
  },
  {
    id: 'CL-REG-2024-v1-R3.1', docId: 'REG-2024-v1', number: 'R 3.1', page: 6, topic: 'registration', aspect: 'timing', stance: 'prohibitive',
    title: 'Semester registration cut-off',
    text: 'Semester registration shall be completed at least 5 days before the commencement of the semester; registration after the cut-off shall not be accepted.',
    condition: cond('days_before_commencement', '>=', 5, 'days'),
  },
  {
    id: 'CL-REG-2024-v1-R3.2', docId: 'REG-2024-v1', number: 'R 3.2', page: 6, topic: 'registration', aspect: 'fee', stance: 'mandatory',
    title: 'Fee payment before registration',
    text: 'Registration shall be completed only after payment of the prescribed fee.',
    condition: cond('fee_paid', '>=', 1, 'flag'),
  },
  {
    id: 'CL-REG-2024-v1-R4.2', docId: 'REG-2024-v1', number: 'R 4.2', page: 9, topic: 'attendance', aspect: 'minimum-attendance', stance: 'mandatory',
    title: 'Minimum attendance for end-semester examination',
    text: 'A student shall have a minimum of 75% attendance in each course to be eligible for the end-semester examination.',
    condition: cond('attendance_pct', '>=', 75, '%'),
  },
  {
    id: 'CL-REG-2024-v1-R4.5', docId: 'REG-2024-v1', number: 'R 4.5', page: 10, topic: 'condonation', aspect: 'shortfall-limit', stance: 'permissive',
    title: 'Condonation of attendance shortage',
    text: 'Shortage of attendance up to 15% may be condoned by the Principal on medical grounds.',
    condition: cond('condonation_pct', '<=', 15, '%'),
  },
  {
    id: 'CL-REG-2024-v1-R6.1', docId: 'REG-2024-v1', number: 'R 6.1', page: 13, topic: 'promotion', aspect: 'credit-requirement', stance: 'mandatory',
    title: 'Promotion to the next academic year',
    text: 'A student shall be promoted to the next academic year if he/she has earned at least 24 credits during the current year.',
    condition: cond('credits_earned', '>=', 24, 'credits'),
  },
  {
    id: 'CL-REG-2024-v1-R7.3', docId: 'REG-2024-v1', number: 'R 7.3', page: 16, topic: 'backlogs', aspect: 'registration-limit', stance: 'prohibitive',
    title: 'Backlog limit for semester registration',
    text: 'A student with more than 4 outstanding backlogs shall not be permitted to register for the next semester.',
    condition: cond('backlog_count', '<=', 4, 'backlogs'),
  },
  {
    id: 'CL-REG-2024-v1-R9.1', docId: 'REG-2024-v1', number: 'R 9.1', page: 19, topic: 'revaluation', aspect: 'application-window', stance: 'mandatory',
    title: 'Revaluation application window',
    text: 'An application for revaluation shall be submitted within 7 days of the publication of results.',
    condition: cond('days_window', '<=', 7, 'days'),
  },
  {
    id: 'CL-REG-2024-v1-R10.2', docId: 'REG-2024-v1', number: 'R 10.2', page: 20, topic: 'supplementary', aspect: 'grade-improvement', stance: 'permissive',
    title: 'Grade improvement through supplementary examination',
    text: 'A student may register for a supplementary examination in a course already passed, for grade improvement.',
  },
  {
    id: 'CL-REG-2024-v1-R11.1', docId: 'REG-2024-v1', number: 'R 11.1', page: 23, topic: 'internship', aspect: 'duration', stance: 'mandatory',
    title: 'Internship duration',
    text: 'Every student shall complete an internship of at least 6 weeks at the end of semester 4.',
    condition: cond('internship_weeks', '>=', 6, 'weeks'),
  },
  {
    id: 'CL-REG-2024-v1-R12.1', docId: 'REG-2024-v1', number: 'R 12.1', page: 24, topic: 'honours', aspect: 'cgpa-cutoff', stance: 'permissive',
    title: 'Honours registration cut-off',
    text: 'Students with a CGPA of 8.0 or above may register for Honours courses.',
    condition: cond('cgpa', '>=', 8, 'CGPA'),
  },
  {
    id: 'CL-REG-2024-v1-A1-R11.1', docId: 'REG-2024-v1-A1', number: 'R 11.1', page: 1, topic: 'internship', aspect: 'duration', stance: 'mandatory',
    title: 'Internship duration (amended)',
    text: 'In modification of R 11.1, the internship shall be of at least 8 weeks.',
    condition: cond('internship_weeks', '>=', 8, 'weeks'),
    amends: 'CL-REG-2024-v1-R11.1',
  },
  {
    id: 'CL-REG-2024-v1-A1-R12.1', docId: 'REG-2024-v1-A1', number: 'R 12.1', page: 2, topic: 'honours', aspect: 'cgpa-cutoff', stance: 'permissive',
    title: 'Honours cut-off (amended)',
    text: 'In modification of R 12.1, students with a CGPA of 7.5 or above may register for Honours courses.',
    condition: cond('cgpa', '>=', 7.5, 'CGPA'),
    amends: 'CL-REG-2024-v1-R12.1',
  },

  // ───────────── Circulars ─────────────
  {
    id: 'CL-CIR-2023-14-C1', docId: 'CIR-2023-14', number: 'C 1', page: 1, topic: 'condonation', aspect: 'shortfall-limit', stance: 'permissive',
    title: 'Condonation limit for semester 5 (2023)',
    text: 'For the semester 5 examinations of 2023, condonation of attendance shortage up to 15% is permitted.',
    condition: cond('condonation_pct', '<=', 15, '%'),
    scope: { schemes: ['SCHEME-2021'], semesters: [5, 5] },
  },
  {
    id: 'CL-CIR-2023-22-C1', docId: 'CIR-2023-22', number: 'C 1', page: 1, topic: 'attendance', aspect: 'minimum-attendance', stance: 'mandatory',
    title: 'Attendance requirement for 2023–24 examinations',
    text: 'The attendance requirement for the end-semester examinations shall be 75% for all programmes.',
    condition: cond('attendance_pct', '>=', 75, '%'),
  },
  {
    id: 'CL-CIR-2024-03-C1', docId: 'CIR-2024-03', number: 'C 1', page: 1, topic: 'condonation', aspect: 'fee-window', stance: 'mandatory',
    title: 'Condonation fee and application window',
    text: 'The condonation fee shall be ₹1,500 and the application shall be submitted within 3 days of the publication of the attendance list.',
    condition: cond('days_window', '<=', 3, 'days'),
    scope: { schemes: [] },
    scopeUnclear: true,
  },
  {
    id: 'CL-CIR-2024-19-C1', docId: 'CIR-2024-19', number: 'C 1', page: 1, topic: 'backlogs', aspect: 'registration-limit', stance: 'prohibitive',
    title: 'Backlog limit for final-year registration',
    text: 'Final-year students with more than 3 outstanding backlogs shall not be permitted to register for semester 7 or 8.',
    condition: cond('backlog_count', '<=', 3, 'backlogs'),
    scope: { schemes: ['SCHEME-2021'], semesters: [7, 8] },
  },
  {
    id: 'CL-CIR-2025-02-C1', docId: 'CIR-2025-02', number: 'C 1', page: 1, topic: 'promotion', aspect: 'credit-requirement', stance: 'mandatory',
    title: 'Revised promotion criteria for 2022 admission batch',
    text: 'Revised promotion criteria: for the 2022 admission batch, promotion to semester 7 requires at least 30 credits earned during the current year.',
    condition: cond('credits_earned', '>=', 30, 'credits'),
    scope: { schemes: ['SCHEME-2021'], batches: ['B22-CSE', 'B22-ECE'], semesters: [7, 7] },
  },
  {
    id: 'CL-CIR-2025-11-C1', docId: 'CIR-2025-11', number: 'C 1', page: 1, topic: 'condonation', aspect: 'shortfall-limit', stance: 'permissive',
    title: 'Condonation limit for semesters 3 and 4',
    text: 'Condonation of attendance shortage for semesters 3 and 4 shall be limited to 10%.',
    condition: cond('condonation_pct', '<=', 10, '%'),
    scope: { schemes: ['SCHEME-2024'], semesters: [3, 4] },
  },
  {
    id: 'CL-CIR-2026-01-C1', docId: 'CIR-2026-01', number: 'C 1', page: 1, topic: 'registration', aspect: 'timing', stance: 'permissive',
    title: 'Late semester registration window',
    text: 'Late semester registration is permitted up to 10 days after the commencement of the semester on payment of a late fee.',
    condition: cond('days_before_commencement', '>=', -10, 'days'),
  },
  {
    id: 'CL-CIR-2026-04-C1', docId: 'CIR-2026-04', number: 'C 1', page: 1, topic: 'revaluation', aspect: 'application-window', stance: 'mandatory',
    title: 'Revaluation window for even semester 2026',
    text: 'Applications for revaluation shall be submitted within 5 days of the publication of results.',
    condition: cond('days_window', '<=', 5, 'days'),
  },
  {
    id: 'CL-CIR-2026-09-C1', docId: 'CIR-2026-09', number: 'C 1', page: 1, topic: 'attendance', aspect: 'minimum-attendance', stance: 'mandatory',
    title: 'Attendance for semesters 1 and 2',
    text: 'For semesters 1 and 2 of the 2024 scheme, the minimum attendance shall be 80%.',
    condition: cond('attendance_pct', '>=', 80, '%'),
    scope: { schemes: ['SCHEME-2024'], semesters: [1, 2] },
    status: 'pending',
    verification: 'unverified',
  },

  // ───────────── Examination notices ─────────────
  {
    id: 'CL-EXM-2026-S5-E1', docId: 'EXM-2026-S5', number: 'E 1', page: 1, topic: 'exam-schedule', aspect: 'odd-sem-2026-exam-start', stance: 'informational',
    title: 'Commencement of odd semester examinations',
    text: 'End-semester examinations for the odd semesters of 2026–27 commence on 10 November 2026.',
    keyDate: '2026-11-10',
  },
  {
    id: 'CL-EXM-2026-S5-E2', docId: 'EXM-2026-S5', number: 'E 2', page: 2, topic: 'exam-schedule', aspect: 'odd-sem-2026-form-deadline', stance: 'informational',
    title: 'Examination registration deadline',
    text: 'The last date for submission of examination registration forms is 30 October 2026.',
    keyDate: '2026-10-30',
  },
  {
    id: 'CL-EXM-2026-S3-E1', docId: 'EXM-2026-S3', number: 'E 1', page: 1, topic: 'supplementary', aspect: 'grade-improvement', stance: 'prohibitive',
    title: 'Eligibility for the December 2026 supplementary examination',
    text: 'The supplementary examination is open only to candidates with outstanding backlogs; grade improvement registrations shall not be accepted.',
  },

  // ───────────── Academic calendars ─────────────
  {
    id: 'CL-CAL-2025-26-A1', docId: 'CAL-2025-26', number: 'A 1', page: 1, topic: 'exam-schedule', aspect: 'odd-sem-2026-registration', stance: 'informational',
    title: 'Odd semester 2026 registration date',
    text: 'Odd semester 2026–27 registration opens on 20 July 2026.',
    keyDate: '2026-07-20',
  },
  {
    id: 'CL-CAL-2026-27-A1', docId: 'CAL-2026-27', number: 'A 1', page: 1, topic: 'exam-schedule', aspect: 'odd-sem-2026-registration', stance: 'informational',
    title: 'Odd semester 2026 registration date',
    text: 'Odd semester 2026–27 registration opens on 5 July 2026.',
    keyDate: '2026-07-05',
  },
  {
    id: 'CL-CAL-2026-27-A2', docId: 'CAL-2026-27', number: 'A 2', page: 2, topic: 'exam-schedule', aspect: 'even-sem-2027-commencement', stance: 'informational',
    title: 'Even semester 2027 commencement',
    text: 'Even semester 2026–27 classes commence on 4 January 2027.',
    keyDate: '2027-01-04',
  },
];

const docFor = (id: string): RegulationDocument => {
  const d = docMap[id];
  if (!d) throw new Error(`Unknown document ${id}`);
  return d;
};

export const CLAUSES: Clause[] = seeds.map((s) => {
  const doc = docFor(s.docId);
  return {
    references: [],
    exempts: [],
    dependsOn: [],
    exceptions: [],
    condition: null,
    status: 'active',
    verification: 'verified',
    origin: 'seed',
    publicationDate: doc.publicationDate,
    effectiveStart: doc.effectiveStart,
    effectiveEnd: doc.effectiveEnd,
    scope: { schemes: doc.schemeIds, ...(doc.branches ? { branches: doc.branches } : {}) },
    ...s,
  } as Clause;
});

export const clauseMap = Object.fromEntries(CLAUSES.map((c) => [c.id, c])) as Record<string, Clause>;
