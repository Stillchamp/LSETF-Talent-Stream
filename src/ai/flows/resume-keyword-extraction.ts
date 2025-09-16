'use server';

/**
 * @fileOverview A resume keyword extraction AI agent.
 *
 * - extractResumeKeywords - A function that handles the resume keyword extraction process.
 * - ExtractResumeKeywordsInput - The input type for the extractResumeKeywords function.
 * - ExtractResumeKeywordsOutput - The return type for the extractResumeKeywords function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const ExtractResumeKeywordsInputSchema = z.object({
  resumeDataUri: z
    .string()
    .describe(
      "The resume, as a data URI that must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."
    ),
});
export type ExtractResumeKeywordsInput = z.infer<typeof ExtractResumeKeywordsInputSchema>;

const ExtractResumeKeywordsOutputSchema = z.object({
  skills: z.array(z.string()).describe('A list of skills extracted from the resume.'),
  experience: z.array(z.string()).describe('A list of work experiences extracted from the resume.'),
  education: z.array(z.string()).describe('A list of educational details extracted from the resume.'),
});
export type ExtractResumeKeywordsOutput = z.infer<typeof ExtractResumeKeywordsOutputSchema>;

export async function extractResumeKeywords(input: ExtractResumeKeywordsInput): Promise<ExtractResumeKeywordsOutput> {
  return extractResumeKeywordsFlow(input);
}

const prompt = ai.definePrompt({
  name: 'extractResumeKeywordsPrompt',
  input: {schema: ExtractResumeKeywordsInputSchema},
  output: {schema: ExtractResumeKeywordsOutputSchema},
  prompt: `You are an expert resume parser.

You will extract key skills, experiences, and education details from the resume.

Resume: {{media url=resumeDataUri}}`,
});

const extractResumeKeywordsFlow = ai.defineFlow(
  {
    name: 'extractResumeKeywordsFlow',
    inputSchema: ExtractResumeKeywordsInputSchema,
    outputSchema: ExtractResumeKeywordsOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);

