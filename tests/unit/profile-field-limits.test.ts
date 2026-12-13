import { describe, it, expect } from 'vitest';
import {
  CompleteAcademicProfileSchema,
  PROFILE_FIELD_LIMITS,
  formatProfileValidationError,
} from '@/lib/validations/profile';

describe('Validation des limites de longueur du profil académique', () => {
  const baseProfile = {
    countryResidence: 'Sénégal',
    academicStatus: 'STUDYING' as const,
    currentDiploma: 'Licence 3 Informatique',
    fieldOfStudy: 'Informatique',
    targetWishes: [
      {
        id: 'w1',
        programName: 'Master Data Science',
        institutionName: 'Université de Lille',
      },
    ],
    reasonsForPrograms: 'Formation parfaitement alignée avec mes cours de L3.',
    reasonFrance: 'Excellence académique et laboratoires de recherche reconnus.',
    professionalGoal: 'Devenir Ingénieur Data au Sénégal après mon Master.',
    isCompleted: true,
  };

  it('accepte des motivations détaillées entre 1001 et 2500 caractères', () => {
    const richMotivation = 'A'.repeat(1800);
    const parsed = CompleteAcademicProfileSchema.safeParse({
      ...baseProfile,
      reasonsForPrograms: richMotivation,
      reasonFrance: richMotivation,
      professionalGoal: richMotivation,
    });
    expect(parsed.success).toBe(true);
  });

  it('rejette un dépassement au-delà de 2500 caractères avec un message précis indiquant le champ', () => {
    const tooLong = 'B'.repeat(PROFILE_FIELD_LIMITS.reasonsForProgramsMax + 10);
    const parsed = CompleteAcademicProfileSchema.safeParse({
      ...baseProfile,
      reasonsForPrograms: tooLong,
    });

    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      const formatted = formatProfileValidationError(parsed.error);
      expect(formatted.message).toContain('Motivation pour ces formations');
      expect(formatted.message).toContain(String(PROFILE_FIELD_LIMITS.reasonsForProgramsMax));
      expect(formatted.fieldErrors.reasonsForPrograms).toBeDefined();
    }
  });
});
