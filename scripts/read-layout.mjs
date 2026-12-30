import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { strict as assert } from 'node:assert';

export const profiles = { basic: 'config/kanata.kbd', plus: 'experimental/plus.kbd' };
const file = path => new URL('../' + path, import.meta.url);

// The WASM simulator accepts text, not files. Follow the same ordered, flat
// includes as Kanata. Reject unsupported entries instead of dropping rules.
export function readLayout(profile) {
  assert(Object.hasOwn(profiles, profile), 'Unknown profile: ' + profile);
  const entry = file(profiles[profile]);
  const lines = readFileSync(entry, 'utf8').trimEnd().split(/\r?\n/);
  assert.equal(lines.length, 2, 'Expected two layout modules in ' + profiles[profile]);
  return lines.map(line => {
    const match = line.trim().match(/^\(include "(\.\.\/layout\/[\w-]+\.kbd)"\)$/);
    assert(match, 'Unexpected layout entry in ' + profiles[profile] + ': ' + line);
    const source = readFileSync(new URL(match[1], entry), 'utf8');
    assert(!/^\s*\(include\b/m.test(source), 'Nested include in ' + match[1]);
    return source;
  }).join('\n');
}

// Both the regression suite and the tutorial use the same pinned engine.
export async function loadSimulator() {
  const pins = JSON.parse(readFileSync(file('tests/simulator.json'), 'utf8'));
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
  return engine;
}
