// Offline replay. Only the two pinned simulator files are loaded as code.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { strict as assert } from 'node:assert';

const file = path => new URL('../' + path, import.meta.url);
const read = path => readFileSync(file(path), 'utf8');
const pins = JSON.parse(read('tests/simulator.json'));
function component(name) {
  const data = readFileSync(file('.local/simulator/' + name));
  assert.equal(createHash('sha256').update(data).digest('hex'), pins[name],
    'Simulator checksum mismatch for ' + name);
  return data;
}

const js = component('kanata_wasm.mjs');
const wasm = component('kanata_wasm_bg.wasm');
const engine = await import('data:text/javascript;base64,' + js.toString('base64'));
engine.initSync({module: wasm});
engine.init();

const modifiers = ['LCtrl','RCtrl','LShift','RShift','LAlt','RAlt','LGui','RGui'];
const profiles = {basic: 'config/kanata.kbd', plus: 'experimental/plus.kbd'};
const cases = read('tests/cases.txt').split(/\r?\n/).flatMap((line, index) => {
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

for (const [name, path] of Object.entries(profiles)) {
  const config = read(path);
  const status = engine.check_config(config);
  assert.match(status, /Config is good!/, status);
  const tests = cases.filter(c => c.profile === 'both' || c.profile === name);
  assert(tests.length > 0, 'No test cases for ' + name);
  let passed = 0;
  for (const test of tests) {
    try {
      const result = keydowns(engine.simulate(config, timeline(test.input)));
      assert.equal(result, test.expected);
      passed++;
    } catch (e) {
      process.exitCode = 1;
      console.error(name, test.group, 'cases.txt:' + test.line, test.input, e.message);
    }
  }
  console.log(name, passed + '/' + tests.length);
}
