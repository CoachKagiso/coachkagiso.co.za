export type AiModelOption = {
  value: string;
  label: string;
  /**
   * Provider intelligence score. Optional because some endpoints publish no
   * score; the dropdown hides the badge when it is absent.
   */
  intelligence?: number;
  inputPrice: number;
  outputPrice: number;
  /**
   * Endpoints that reject `reasoning: { effort: 'none' }` outright rather than ignoring it.
   * The Settings reasoning toggle cannot turn thinking off for these, so the request is sent
   * without the disable instead of being rejected.
   */
  requiresReasoning?: boolean;
  /**
   * Whether the endpoint accepts image content. Image requests fall back to a capable model
   * when the configured one is text only, so an attachment never fails on model choice alone.
   * Verify these against the provider before relying on them.
   */
  supportsVision?: boolean;
  /**
   * Preview or cloaked endpoints. Never chosen automatically: they can vanish,
   * change behaviour, or - as with the DeepSeek vision preview - be unreachable
   * under a data policy that denies training, which surfaces as a 404 on every
   * request rather than as a model that simply performs badly.
   */
  experimental?: boolean;
  /** Eligible for manual selection while dashboard workflows are being tested. */
  trial?: boolean;
};

export const ZAI_TEST_MODEL = 'glm-5.2';
export const DEFAULT_OPENROUTER_PRIMARY_MODEL = 'deepseek/deepseek-v4.1-flash';
export const DEFAULT_OPENROUTER_SECONDARY_MODEL = 'deepseek/deepseek-v4.1-flash';

// USD per million tokens. Base prices from OpenRouter's model catalog
// (checked 2026-12-09); provider and context-length pricing can differ.
export const OPENROUTER_MODEL_OPTIONS: AiModelOption[] = [
  // Artificial Analysis Intelligence Index v5.0.2, highest published effort.
  // Leave models without a verified score on this scale unscored.
  { value: 'google/gemini-4-neon', label: 'google/gemini-4-neon', intelligence: 62, inputPrice: 3, outputPrice: 15, supportsVision: true, requiresReasoning: true, trial: true },
  { value: 'anthropic/claude-opus-5.5', label: 'anthropic/claude-opus-5.5', intelligence: 59, inputPrice: 4.0, outputPrice: 20.0, requiresReasoning: true, supportsVision: true },
  { value: 'openai/gpt-6.2-sol', label: 'openai/gpt-6.2-sol', intelligence: 57, inputPrice: 2, outputPrice: 10, supportsVision: true, trial: true },
  { value: 'google/gemini-4-hydrogen', label: 'google/gemini-4-hydrogen', intelligence: 54, inputPrice: 1.5, outputPrice: 7.5, supportsVision: true, requiresReasoning: true, trial: true },
  { value: 'minimax/minimax-m4', label: 'minimax/minimax-m4', intelligence: 47, inputPrice: 0.80, outputPrice: 3.10, supportsVision: true, requiresReasoning: true },
  { value: 'meta/muse-ember-1.1:free', label: 'meta/muse-ember-1.1:free', intelligence: 41, inputPrice: 0, outputPrice: 0, supportsVision: true, requiresReasoning: true, trial: true },
  { value: 'anthropic/claude-haiku-5.5', label: 'anthropic/claude-haiku-5.5', intelligence: 37, inputPrice: 0.10, outputPrice: 0.50, supportsVision: true },
  { value: 'deepseek/deepseek-v4.1-flash-1017', label: 'deepseek/deepseek-v4.1-flash-1017', intelligence: 32, inputPrice: 0.0019, outputPrice: 0.33, supportsVision: true, trial: true },
  { value: 'xiaomi/mimo-v2.6-pro', label: 'xiaomi/mimo-v2.6-pro', intelligence: 30, inputPrice: 0.435, outputPrice: 0.87, supportsVision: true },
  { value: 'z-ai/glm-5.3-flash', label: 'z-ai/glm-5.3-flash', intelligence: 28, inputPrice: 0.042, outputPrice: 0.184, requiresReasoning: true, supportsVision: true },
  { value: 'xiaomi/mimo-v2.6-flash', label: 'xiaomi/mimo-v2.6-flash', intelligence: 27, inputPrice: 0.14, outputPrice: 0.28, supportsVision: true },
  { value: 'google/gemini-3.8-flash', label: 'google/gemini-3.8-flash', inputPrice: 0.825, outputPrice: 4.125, requiresReasoning: true, supportsVision: true },
  { value: 'deepseek/deepseek-v4.1-flash', label: 'deepseek/deepseek-v4.1-flash', inputPrice: 0.0019, outputPrice: 0.50, supportsVision: true },
];

const openRouterModelValues = new Set(OPENROUTER_MODEL_OPTIONS.map((option) => option.value));

export function isOpenRouterProductionModel(value: unknown): value is string {
  return typeof value === 'string' && openRouterModelValues.has(value);
}

export function normalizeOpenRouterModel(value: unknown, fallback: string) {
  return isOpenRouterProductionModel(value) ? value : fallback;
}

const reasoningMandatoryModels = new Set(
  OPENROUTER_MODEL_OPTIONS.filter((option) => option.requiresReasoning).map((option) => option.value),
);

export function modelRequiresReasoning(model: unknown) {
  return typeof model === 'string' && reasoningMandatoryModels.has(model);
}

const visionCapableModels = new Set(
  OPENROUTER_MODEL_OPTIONS.filter((option) => option.supportsVision).map((option) => option.value),
);

export function modelSupportsVision(model: unknown) {
  return typeof model === 'string' && visionCapableModels.has(model);
}

/**
 * Used when an image is attached but the configured model cannot read images.
 * Experimental endpoints are excluded from automatic fallback and only used
 * when explicitly selected.
 */
export function getFallbackVisionModel() {
  const visionModels = OPENROUTER_MODEL_OPTIONS.filter((option) => option.supportsVision && !option.trial);
  // Experimental endpoints are opt-in only. Cheapness must not make a preview
  // model the silent default for reading documents.
  const stable = visionModels.filter((option) => !option.experimental);
  const pool = stable.length > 0 ? stable : visionModels;
  return pool.sort((a, b) => (a.inputPrice + a.outputPrice) - (b.inputPrice + b.outputPrice))[0]?.value || null;
}
