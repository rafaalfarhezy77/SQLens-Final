import "server-only";

import {
  aiTutorResponseSchema,
  type AiTutorResponse,
} from "@/lib/api/contracts/ai-tutor";
import { apiErrorSchema } from "@/lib/api/contracts/api-error";
import { callAuthenticatedFastApi } from "@/lib/api/server/fastapi-client";

export async function askAiTutor(
  prompt: string,
  query?: string,
  context?: string,
): Promise<{ response?: AiTutorResponse; error?: string }> {
  const trimmedPrompt = prompt.trim().slice(0, 2_000);
  const trimmedQuery = query?.trim().slice(0, 1_000);
  const trimmedContext = context?.trim().slice(0, 100);

  if (trimmedPrompt.length < 3) {
    return { error: "Pertanyaan untuk AI Tutor minimal 3 karakter." };
  }

  try {
    const response = await callAuthenticatedFastApi("/v1/ai-tutor/ask", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        prompt: trimmedPrompt,
        ...(trimmedQuery ? { query: trimmedQuery } : {}),
        ...(trimmedContext ? { context: trimmedContext } : {}),
      }),
      timeoutMs: 25_000,
    });

    if (!response.ok) {
      const apiError = apiErrorSchema.safeParse(response.body);
      return {
        error: apiError.success
          ? apiError.data.message
          : "AI Tutor tidak dapat merespons saat ini.",
      };
    }

    const parsed = aiTutorResponseSchema.safeParse(response.body);
    return parsed.success
      ? { response: parsed.data }
      : {
          error:
            "Respons AI Tutor tidak memenuhi format pembelajaran yang aman.",
        };
  } catch {
    return { error: "AI Tutor tidak dapat dihubungi saat ini." };
  }
}
