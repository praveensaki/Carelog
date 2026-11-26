import { describe, expect, it } from 'vitest';
import type { Appointment, Medication, Symptom } from '../entities/index.js';
import { composeSummary } from './visits.js';

const med = (name: string, dose: string | null = null, schedule: string | null = null) =>
  ({ name, dose, schedule }) as Medication;

describe('N-04 visit preparation summary', () => {
  it('includes only the items the user selected, plus their questions', () => {
    const body = composeSummary({
      appointment: { title: 'Diabetes check-up', clinic: 'Vårdcentralen Söder', startsAt: new Date('2027-02-03T09:30:00Z') } as Appointment,
      medications: [med('Metformin', '500 mg', 'twice a day')],
      symptoms: [{ notedOn: '2027-01-28', description: 'tired in the afternoons', severity: 2 } as Symptom],
      questions: ['Should we check my HbA1c?'],
    });
    expect(body).toContain('Diabetes check-up, Vårdcentralen Söder');
    expect(body).toContain('• Metformin 500 mg, twice a day');
    expect(body).toContain('tired in the afternoons (2/5)');
    expect(body).toContain('• Should we check my HbA1c?');
  });

  it('says clearly that it is not a medical record', () => {
    const body = composeSummary({ appointment: null, medications: [], symptoms: [], questions: [] });
    expect(body).toContain('Not a medical record');
    expect(body).toContain('• None selected');
  });
});
