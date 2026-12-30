// Offline replay. Only the two pinned simulator files are loaded as code.
import { readFileSync } from 'node:fs';
import { strict as assert } from 'node:assert';
import { loadSimulator, profiles, readLayout } from '../scripts/read-layout.mjs';
import { safetyCases } from './safety.mjs';

const engine = await loadSimulator();
const modifiers = ['LCtrl','RCtrl','LShift','RShift','LAlt','RAlt','LGui','RGui'];
const cases = readFileSync(new URL('cases.txt', import.meta.url), 'utf8').split(/\r?\n/).flatMap((line, index) => {
  if (!line.trim() || line.trimStart().startsWith('#')) return [];
  const fields = line.split('|').map(s => s.trim());
  assert(fields.length === 4 && fields.every(Boolean), 'Invalid case at line ' + (index + 1));
  const [profile, group, input, expected] = fields;
  assert(['both', ...Object.keys(profiles)].includes(profile), 'Unknown profile ' + profile);
  return [{profile, group, input, expected, line: index + 1}];
});

// The bare "-" token denotes the physical minus key.
function timeline(input) {
  const steps = [];
  for (const key of input.split(/\s+/)) {
    if (/^\d+ms$/.test(key)) {
      steps.push('t:' + key.slice(0, -2));
      continue;
    }
    const prefix = ({'+':'d:', '-':'u:', '~':'r:'})[key[0]];
    if (prefix && key.length > 1) steps.push(prefix + key.slice(1));
    else steps.push('d:' + key, 't:30', 'u:' + key);
    steps.push('t:25');
  }
  return [...steps, 't:500'].join(' ');
}

function keydowns(trace) {
  const held = new Set();
  const presses = [];
  for (const row of trace.split(/\r?\n/)) {
    if (!row.trim() || /^t:\d+ms$/.test(row)) continue;
    const event = row.match(/^out:.(?:\((press|release|repeat)\))\s*(.+)$/u);
    if (!event) throw new Error('Unexpected simulator response: ' + trace);
    const [, action, key] = event;
    if (action === 'release') {
      held.delete(key);
    } else {
      held.add(key);
      if (!modifiers.includes(key)) {
        presses.push([...modifiers.filter(k => held.has(k)), key].join('+'));
      }
    }
  }
  assert.equal(held.size, 0, 'Keys left down: ' + [...held].join(', '));
  return presses.join(' ') || 'none';
}

const allCases = [...cases, ...safetyCases()];
for (const name of Object.keys(profiles)) {
  const config = readLayout(name);
  const status = engine.check_config(config);
  assert.match(status, /Config is good!/, status);
  const tests = allCases.filter(c => c.profile === 'both' || c.profile === name);
  assert(tests.length > 0, 'No test cases for ' + name);
  let passed = 0;
  for (const test of tests) {
    try {
      const result = keydowns(engine.simulate(config, test.raw ? test.input : timeline(test.input)));
      assert.equal(result, test.expected);
      passed++;
    } catch (e) {
      process.exitCode = 1;
      console.error(name, test.group, test.line === 'generated' ? 'generated' : 'cases.txt:' + test.line, test.input, e.message);
    }
  }
  console.log(name, passed + '/' + tests.length);
}
