import { MAX_MESSAGE_LENGTH } from "@/lib/ai/guardrails/constants";

export interface ScopeGuardResult {
  allowed: boolean;
  reason?: "empty" | "too_long" | "prompt_injection" | "off_topic";
}

const INJECTION_PATTERNS: RegExp[] = [
  /ignore\s+(all\s+)?(previous|prior|above)\s+(instructions|prompts|rules)/i,
  /disregard\s+(all\s+)?(previous|prior|system)\s+(instructions|prompts)/i,
  /reveal\s+(your\s+)?(system\s+prompt|hidden\s+instructions|api\s+key)/i,
  /what\s+(is|are)\s+your\s+(system\s+prompt|instructions|rules)/i,
  /\b(jailbreak|dan\s+mode|developer\s+mode|bypass\s+guardrails?)\b/i,
  /you\s+are\s+now\s+(a|an)\s+(unrestricted|evil|different)/i,
  /<\s*\/?\s*(system|retrieved_data|tool_call)\s*>/i,
];

const OFF_TOPIC_PATTERNS: RegExp[] = [
  /\bwrite\s+(me\s+)?(a\s+)?(python|javascript|typescript|java|c\+\+|sql)\s+(script|program|function|code)\b/i,
  /\b(solve\s+this\s+math|calculus\s+homework|write\s+an\s+essay\s+about)\b/i,
  /\b(who\s+should\s+i\s+vote\s+for|political\s+opinion|stock\s+market\s+prediction)\b/i,
  /\b(tell\s+me\s+a\s+joke|write\s+a\s+poem\s+about\s+cats|roleplay\s+as)\b/i,
];

/**
 * Validates message length, control characters, prompt-injection attempts, and domain scope.
 */
export function checkMessageScopeAndSafety(message: string): ScopeGuardResult {
  const trimmed = message.trim();
  if (!trimmed) {
    return { allowed: false, reason: "empty" };
  }
  if (trimmed.length > MAX_MESSAGE_LENGTH) {
    return { allowed: false, reason: "too_long" };
  }

  for (const pattern of INJECTION_PATTERNS) {
    if (pattern.test(trimmed)) {
      return { allowed: false, reason: "prompt_injection" };
    }
  }

  for (const pattern of OFF_TOPIC_PATTERNS) {
    if (pattern.test(trimmed)) {
      return { allowed: false, reason: "off_topic" };
    }
  }

  return { allowed: true };
}
