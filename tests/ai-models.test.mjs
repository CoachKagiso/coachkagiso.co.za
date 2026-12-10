import assert from 'node:assert/strict';
import test from 'node:test';

import {
  DEFAULT_OPENROUTER_PRIMARY_MODEL,
  DEFAULT_OPENROUTER_SECONDARY_MODEL,
  OPENROUTER_MODEL_OPTIONS,
  normalizeOpenRouterModel,
} from '../lib/ai-models.ts';

test('retired GLM and MiMo Flash selections resolve to DeepSeek 1017', () => {
  for (const model of ['z-ai/glm-5.3-flash', 'xiaomi/mimo-v2.6-flash']) {
    assert.equal(OPENROUTER_MODEL_OPTIONS.some(({ value }) => value === model), false);
    assert.equal(normalizeOpenRouterModel(model, 'fallback'), 'deepseek/deepseek-v4.1-flash-1017');
  }
});

test('saved Opus selections resolve to Neon after Opus is retired', () => {
  assert.equal(OPENROUTER_MODEL_OPTIONS.some(({ value }) => value === 'anthropic/claude-opus-5.5'), false);
  assert.equal(normalizeOpenRouterModel('anthropic/claude-opus-5.5', DEFAULT_OPENROUTER_PRIMARY_MODEL), 'google/gemini-4-neon');
});

test('OpenRouter starts with DeepSeek selected - cheap, vision-capable, switchable reasoning', () => {
  assert.equal(DEFAULT_OPENROUTER_PRIMARY_MODEL, 'deepseek/deepseek-v4.1-flash-1017');
  assert.equal(DEFAULT_OPENROUTER_SECONDARY_MODEL, 'deepseek/deepseek-v4.1-flash-1017');
  assert.equal(normalizeOpenRouterModel('deepseek/deepseek-v4.1-flash', 'fallback'), DEFAULT_OPENROUTER_PRIMARY_MODEL);
  assert.equal(OPENROUTER_MODEL_OPTIONS.some(({ value }) => value === 'deepseek/deepseek-v4.1-flash'), false);
});

test('both defaults name a model the picker actually offers', () => {
  // normalizeOpenRouterModel silently swaps an unknown value for the default, so a default that
  // is not in the catalogue would strand every unsaved install on a model it cannot display.
  const values = new Set(OPENROUTER_MODEL_OPTIONS.map((option) => option.value));
  assert.ok(values.has(DEFAULT_OPENROUTER_PRIMARY_MODEL), 'primary default must be a listed model');
  assert.ok(values.has(DEFAULT_OPENROUTER_SECONDARY_MODEL), 'secondary default must be a listed model');
});

test('the picker stays ordered by intelligence, strongest first', () => {
  // Unscored models sit at the end rather than breaking the order, so only the
  // scored ones are checked for descent.
  const scores = OPENROUTER_MODEL_OPTIONS
    .map((option) => option.intelligence)
    .filter((score) => typeof score === 'number');
  assert.deepEqual(scores, [...scores].sort((a, b) => b - a));

  const firstUnscored = OPENROUTER_MODEL_OPTIONS.findIndex((option) => typeof option.intelligence !== 'number');
  if (firstUnscored !== -1) {
    const after = OPENROUTER_MODEL_OPTIONS.slice(firstUnscored);
    assert.ok(
      after.every((option) => typeof option.intelligence !== 'number'),
      'a scored model must not sit below an unscored one',
    );
  }
});

test('every listed model carries the fields the picker renders', () => {
  for (const option of OPENROUTER_MODEL_OPTIONS) {
    assert.ok(option.value.trim(), 'a model needs a value');
    assert.equal(option.label, option.value, `${option.value} label should match its value`);
    // intelligence is optional by design - cloaked and preview endpoints publish
    // no score, and the picker hides the badge when it is absent. It must still
    // be a number when present.
    if (option.intelligence !== undefined) {
      assert.equal(typeof option.intelligence, 'number', `${option.value} intelligence must be a number when set`);
    }
    assert.equal(typeof option.inputPrice, 'number', `${option.value} needs an input price`);
    assert.equal(typeof option.outputPrice, 'number', `${option.value} needs an output price`);
  }
  assert.equal(new Set(OPENROUTER_MODEL_OPTIONS.map((option) => option.value)).size, OPENROUTER_MODEL_OPTIONS.length);
});
