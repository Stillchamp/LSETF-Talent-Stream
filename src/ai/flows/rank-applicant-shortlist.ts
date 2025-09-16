// src/ai/flows/rank-applicant-shortlist.ts
'use server';

/**
 * @fileOverview Ranks a list of applicants based on weighted scoring criteria, providing clear reasoning for each ranking.
 *
 * - rankApplicantShortlist - A function that generates a ranked list of applicants based on scoring.
 * - RankApplicantShortlistInput - The input type for the rankApplicantShortlist function.
 * - RankApplicantShortlistOutput - The return type for the rankApplicantShortlist function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

// Define the schema for an individual applicant
const ApplicantSchema = z.object({
  id: z.string().describe('Unique identifier for the applicant.'),
  name: z.string().describe('Name of the applicant.'),
  skills: z.string().describe('Comma-separated list of skills.'),
  experienceYears: z.number().describe('Years of relevant work experience.'),
  educationLevel: z.string().describe('Highest education level achieved.'),
  certifications: z.string().describe('List of certifications.'),
  testScore: z.number().describe('Score on a standardized test.'),
});

// Define the input schema for the rankApplicantShortlist function
const RankApplicantShortlistInputSchema = z.object({
  applicants: z.array(ApplicantSchema).describe('Array of applicant objects.'),
  skillWeight: z.number().describe('Weight for skills (0-1).'),
  experienceWeight: z.number().describe('Weight for experience (0-1).'),
  educationWeight: z.number().describe('Weight for education (0-1).'),
  certificationWeight: z.number().describe('Weight for certifications (0-1).'),
  testScoreWeight: z.number().describe('Weight for test score (0-1).'),
});
export type RankApplicantShortlistInput = z.infer<typeof RankApplicantShortlistInputSchema>;

// Define the output schema for the rankApplicantShortlist function
const RankApplicantShortlistOutputSchema = z.array(
  z.object({
    applicantId: z.string().describe('The ID of the applicant.'),
    rank: z.number().describe('The rank of the applicant.'),
    reasoning: z.string().describe('The reasoning behind the applicant\'s ranking.'),
  })
);
export type RankApplicantShortlistOutput = z.infer<typeof RankApplicantShortlistOutputSchema>;


// Define the tool to calculate the weighted score
const calculateWeightedScore = ai.defineTool({
  name: 'calculateWeightedScore',
  description: 'Calculates a weighted score for an applicant based on skills, experience, education, certifications and test score.',
  inputSchema: z.object({
    applicant: ApplicantSchema,
    skillWeight: z.number().describe('Weight for skills (0-1).'),
    experienceWeight: z.number().describe('Weight for experience (0-1).'),
    educationWeight: z.number().describe('Weight for education (0-1).'),
    certificationWeight: z.number().describe('Weight for certifications (0-1).'),
    testScoreWeight: z.number().describe('Weight for test score (0-1).'),
  }),
  outputSchema: z.number().describe('The calculated weighted score.'),
}, async (input) => {
  const {
    applicant,
    skillWeight,
    experienceWeight,
    educationWeight,
    certificationWeight,
    testScoreWeight,
  } = input;

  // Assign scores to different fields and normalize them to be between 0 and 1
  const skillsScore = applicant.skills ? applicant.skills.split(',').length / 10 : 0; // Assuming 10 is the max number of skills
  const experienceScore = applicant.experienceYears > 10 ? 1 : applicant.experienceYears / 10;
  const educationScore = educationLevelToScore(applicant.educationLevel);
  const certificationScore = applicant.certifications ? applicant.certifications.split(',').length / 5 : 0; // Assuming 5 is the max number of certifications
  const testScore = applicant.testScore / 100; // Assuming max test score is 100

  const weightedScore = (
    (skillsScore * skillWeight) +
    (experienceScore * experienceWeight) +
    (educationScore * educationWeight) +
    (certificationScore * certificationWeight) +
    (testScore * testScoreWeight)
  );

  return weightedScore;
});

// Helper function to map education level to a score
function educationLevelToScore(educationLevel: string): number {
  switch (educationLevel.toLowerCase()) {
    case 'high school': return 0.2;
    case 'associate degree': return 0.4;
    case 'bachelor degree': return 0.6;
    case 'master degree': return 0.8;
    case 'phd': return 1.0;
    default: return 0;
  }
}

const rankApplicantShortlistPrompt = ai.definePrompt({
  name: 'rankApplicantShortlistPrompt',
  input: { schema: RankApplicantShortlistInputSchema },
  output: { schema: RankApplicantShortlistOutputSchema },
  tools: [calculateWeightedScore],
  prompt: `You are an expert talent acquisition specialist.

You will rank a list of applicants based on their qualifications, experience, education, certifications and test scores.
You must use the provided calculateWeightedScore tool to generate a weighted score for each applicant.
Use the provided weights for each criteria to calculate the overall score for each applicant.

Input:
{{{json applicants}}}

For each applicant, compute a score and provide clear reasoning for their ranking.

Output the ranked list of applicants with their rank and reasoning for the rank.
Ensure the output is a JSON array of objects, where each object contains the applicantId, rank, and reasoning.
`,
});


const rankApplicantShortlistFlow = ai.defineFlow(
  {
    name: 'rankApplicantShortlistFlow',
    inputSchema: RankApplicantShortlistInputSchema,
    outputSchema: RankApplicantShortlistOutputSchema,
  },
  async input => {
    const { output } = await rankApplicantShortlistPrompt(input);
    return output ?? [];
  }
);

export async function rankApplicantShortlist(input: RankApplicantShortlistInput): Promise<RankApplicantShortlistOutput> {
  return rankApplicantShortlistFlow(input);
}

export type { ApplicantSchema };
