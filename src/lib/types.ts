import { z } from 'zod';
import type { ApplicantSchema as GenkitApplicantSchema } from '@/ai/flows/rank-applicant-shortlist';

export const ApplicantSchema = z.custom<z.infer<typeof GenkitApplicantSchema>>();

export type Applicant = z.infer<typeof ApplicantSchema>;

export const RankedApplicantSchema = z.object({
  applicantId: z.string().describe('The ID of the applicant.'),
  rank: z.number().describe('The rank of the applicant.'),
  reasoning: z.string().describe('The reasoning behind the applicant\'s ranking.'),
});

export type RankedApplicant = z.infer<typeof RankedApplicantSchema> & { applicantData: Applicant };

export const WeightsSchema = z.object({
    skillWeight: z.number(),
    experienceWeight: z.number(),
    educationWeight: z.number(),
    certificationWeight: z.number(),
    testScoreWeight: z.number(),
});

export type Weights = z.infer<typeof WeightsSchema>;
