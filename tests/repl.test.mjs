import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {before, beforeEach, test} from 'node:test';
import {DiamondRepl} from '../js/diamond-wasm.js';
import {EXAMPLES} from '../js/repl-examples.js';

// Exercise the actual homepage examples and shipped module, without a browser
// or external dependencies. Visual and keyboard browser checks remain manual.
const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const chips = [...html.matchAll(/data-repl-example="([^"]*)"/g)].map((match) => match[1]);
let repl;
before(async () => {
  repl = await DiamondRepl.load(await readFile(new URL('../wasm/diamond.wasm', import.meta.url)));
  // The cuts the page mounts for require_cut (js/repl.js).
  const cuts = JSON.parse(await readFile(new URL('../wasm/cuts.json', import.meta.url), 'utf8'));
  for (const [path, text] of Object.entries(cuts)) repl.addFile(path, text);
});
beforeEach(() => repl.reset());

// Runs a step the way js/repl.js does: every line of its code submitted in turn. Returns the
// result of the last line, which is what the step shows.
const runStep = (step) => {
  let result;
  for (const line of step.code.split('\n')) result = repl.submit(line);
  return result;
};

test('every chip names an example, and every example has a chip', () => {
  assert.deepEqual(chips, EXAMPLES.map((example) => example.id));
  for (const example of EXAMPLES) {
    assert(example.steps.length > 0, example.id);
    for (const step of example.steps) assert(step.note && step.code, example.id);
  }
});

// What the last line of each example shows.
const outcomes = {
  types: '19.75',
  nil: 'hello, Ada',
  classes: 'Rex says woof',
  blocks: '30',
  structs: 'true',
  mjolnir: '[Ada]',
  errors: 'rescued: negative',
};
for (const example of EXAMPLES) {
  test(`homepage ${example.label} example`, () => {
    const results = example.steps.map(runStep);
    // Every step finishes its entry: none leaves the REPL waiting for more input.
    for (const result of results) assert.notEqual(result.kind, 'continue', example.id);
    const last = results.at(-1);
    if (example.id === 'types') assert.equal(last.text, 'adding up [12.5, 7.25]\n19.75');
    else assert.deepEqual(last, {kind: 'ok', text: outcomes[example.id]});
    // Only the steps written to fail do.
    const failing = results.flatMap((result, index) => (result.kind === 'error' ? [index] : []));
    if (example.id === 'types') {
      // The untyped call runs, printing, then fails; the typed one is rejected before it runs.
      assert.deepEqual(failing, [2, 4]);
      assert.equal(results[2].output, 'adding up 12.50\n');
      assert.match(results[2].text, /undefined method 'sum' for String/);
      assert.match(results[4].text, /expected Array\[Float\], got String/);
      assert.doesNotMatch(results[4].text, /adding up/);
    } else if (example.id === 'nil') {
      assert.deepEqual(failing, [2]);
      assert.match(results[2].text, /expected String, got String \| Nil/);
    } else {
      assert.deepEqual(failing, []);
    }
  });
}
test('later submissions retain printed output without replaying old output', () => {
  for (const word of ['first', 'second', 'third']) {
    assert.deepEqual(repl.submit(`puts("${word}")`), {kind: 'ok', text: `${word}\nnil`});
  }
});
test('completion uses session receivers and leaves evaluation working', () => {
  repl.submit('words = ["a", "b"]');
  const result = repl.complete('words.ma');
  assert.equal(result.prefix, 'ma');
  assert(result.labels.includes('map'));
  assert(result.labels.every((label) => label.startsWith('ma')));
  assert.deepEqual(repl.submit('words.length()'), {kind: 'ok', text: '2'});
});
test('the page has the sqlite3 cut', () => {
  repl.submit('require_cut "sqlite3"');
  repl.submit('db = SQLite3.open(":memory:")');
  repl.submit('db.execute("CREATE TABLE people (name TEXT, age INTEGER)")');
  repl.submit('db.execute("INSERT INTO people VALUES (?, ?)", ["Ada", 36])');
  assert.deepEqual(repl.submit('db.query("SELECT * FROM people")'), {kind: 'ok', text: '[{name: Ada, age: 36}]'});
});
