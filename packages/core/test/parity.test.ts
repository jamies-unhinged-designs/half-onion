// The TypeScript engine must agree with the Python reference engine.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { formatReason, suggestDinners } from '../src/index.ts';

const scenarios = JSON.parse(readFileSync(new URL('./fixtures/parity.json', import.meta.url), 'utf8'));

test('matches the Python engine on 200 fixed scenarios', () => {
  assert.equal(scenarios.length, 200);
  for (const [i, s] of scenarios.entries()) {
    const got = suggestDinners(s).map((r) => ({
      templateId: r.templateId,
      matchedFoodIds: r.matchedFoodIds,
      missingRoles: r.missingRoles,
      score: r.score,
      reason: formatReason(r),
    }));
    assert.deepEqual(got, s.expected, `scenario ${i}`);
  }
});
