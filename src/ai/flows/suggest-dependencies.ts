'use server';

/**
 * @fileOverview Suggests relevant dependencies based on a user-provided app description.
 *
 * - suggestDependencies - A function that suggests dependencies based on the app description.
 * - SuggestDependenciesInput - The input type for the suggestDependencies function.
 * - SuggestDependenciesOutput - The return type for the suggestDependencies function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const SuggestDependenciesInputSchema = z.object({
  appDescription: z
    .string()
    .describe('A description of the app the user wants to build.'),
});
export type SuggestDependenciesInput = z.infer<typeof SuggestDependenciesInputSchema>;

const SuggestDependenciesOutputSchema = z.object({
  suggestedDependencies: z
    .string()
    .describe('A list of suggested dependencies for the app, separated by commas.'),
});
export type SuggestDependenciesOutput = z.infer<typeof SuggestDependenciesOutputSchema>;

export async function suggestDependencies(input: SuggestDependenciesInput): Promise<SuggestDependenciesOutput> {
  return suggestDependenciesFlow(input);
}

const prompt = ai.definePrompt({
  name: 'suggestDependenciesPrompt',
  input: {schema: SuggestDependenciesInputSchema},
  output: {schema: SuggestDependenciesOutputSchema},
  prompt: `You are a helpful assistant that suggests dependencies for a React Native app based on its description.

  Given the following description of the app:
  {{appDescription}}

  Suggest a list of relevant dependencies, separated by commas.
  Do not include any explanation, just the list of dependencies.
  Dependencies should be npm installable names.
  Example:
  react-native-maps, @react-native-community/netinfo, react-native-image-picker`,
});

const suggestDependenciesFlow = ai.defineFlow(
  {
    name: 'suggestDependenciesFlow',
    inputSchema: SuggestDependenciesInputSchema,
    outputSchema: SuggestDependenciesOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
