import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { ROOT, main as bundle } from '../tools/build_ai_bundle.mjs';

const read = (rel) => readFileSync(resolve(ROOT, rel), 'utf8').replace(/\r\n/g, '\n');
const SKILL = 'skills/metabase-design-kit/SKILL.md';

test('Claude Code and Codex skill copies are identical', () => {
  assert.equal(read(`.claude/${SKILL}`), read(`.agents/${SKILL}`));
});

test('skill links resolve from both skill folders', () => {
  for (const base of ['.claude', '.agents']) {
    const dir = resolve(ROOT, base, 'skills/metabase-design-kit');
    for (const [, link] of read(`${base}/${SKILL}`).matchAll(/\]\((\.\.\/[^)#]+)\)/g)) {
      assert.ok(existsSync(resolve(dir, link)), `${base}: broken link ${link}`);
    }
  }
});

test('every tool-specific instruction file points to AGENTS.md', () => {
  for (const rel of ['CLAUDE.md', 'GEMINI.md', '.github/copilot-instructions.md', '.cursor/rules/metabase-design-kit.mdc']) {
    assert.match(read(rel), /AGENTS\.md/, rel);
  }
});

test('relative links in the docs resolve', () => {
  for (const rel of ['AGENTS.md', 'README.md', 'README.fa.md', 'docs/design-system.md', 'docs/recipes.md', 'docs/metabase-limits.md',
    'docs/standards/dashboard-design.md', 'docs/standards/visual-selection.md', 'docs/standards/visual-design.md', 'docs/standards/color-and-accessibility.md']) {
    const dir = resolve(ROOT, rel, '..');
    // ../../../<repo> leaves the repository: on GitHub it points at a sibling repository of the same owner.
    for (const [, link] of read(rel).matchAll(/\]\((?!https?:|#|mailto:|\.\.\/\.\.\/\.\.\/)([^)#\s]+)/g)) assert.ok(existsSync(resolve(dir, link)), `${rel}: broken link ${link}`);
  }
});

test('AI bundles are up to date', () => {
  assert.equal(bundle(['--check']), 0, 'run node tools/build_ai_bundle.mjs');
});
