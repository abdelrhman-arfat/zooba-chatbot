import { z } from "zod";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";

/**
 * Uses Gemini (when configured) to map ambiguous CSV headers to target DB schema keys.
 */
export async function inferCsvMappingWithAi<T extends string>(input: {
  headers: string[];
  sampleRows: Array<Record<string, string>>;
  currentMapping: Record<string, T>;
  allowedKeys: readonly T[];
}): Promise<Record<string, T>> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const hasRealKey =
    Boolean(apiKey) &&
    !apiKey!.startsWith("your_") &&
    apiKey !== "dummy-e2e-placeholder";

  if (!hasRealKey || input.headers.length === 0) {
    return input.currentMapping;
  }

  const hasName = Object.values(input.currentMapping).includes("name" as T);
  const hasUnmapped = Object.values(input.currentMapping).includes("ignore" as T);
  if (hasName && !hasUnmapped) {
    return input.currentMapping;
  }

  try {
    const schema = z.object({
      mapping: z.array(
        z.object({
          column: z.string(),
          field: z.enum(input.allowedKeys as unknown as [T, ...T[]]),
        })
      ),
    });

    const model = new ChatGoogleGenerativeAI({
      apiKey,
      model: "gemini-2.5-flash",
      temperature: 0,
    }).withStructuredOutput(schema);

    const response = await model.invoke([
      [
        "system",
        `Map each CSV column to one of these target fields: ${input.allowedKeys.join(", ")}. Use "ignore" only if a column does not match any target field.`,
      ],
      [
        "human",
        JSON.stringify({
          headers: input.headers,
          sampleRows: input.sampleRows.slice(0, 3),
          currentMapping: input.currentMapping,
        }),
      ],
    ]);

    const next = { ...input.currentMapping };
    for (const item of response.mapping) {
      if (input.headers.includes(item.column)) {
        next[item.column] = item.field;
      }
    }
    return next;
  } catch {
    return input.currentMapping;
  }
}
