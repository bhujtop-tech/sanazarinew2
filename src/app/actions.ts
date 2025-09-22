'use server';

import { suggestDependencies } from '@/ai/flows/suggest-dependencies';
import { z } from 'zod';

const SuggestDependenciesInputSchema = z.object({
  appDescription: z.string().min(10, 'App description must be at least 10 characters long.'),
});

export async function getSuggestedDependencies(appDescription: string) {
  try {
    const validatedInput = SuggestDependenciesInputSchema.safeParse({ appDescription });
    if (!validatedInput.success) {
      return { error: validatedInput.error.format().appDescription?._errors.join(', ') || 'Invalid input.' };
    }

    const result = await suggestDependencies(validatedInput.data);
    return { suggestedDependencies: result.suggestedDependencies };
  } catch (error) {
    console.error(error);
    return { error: 'Failed to suggest dependencies. Please try again.' };
  }
}
