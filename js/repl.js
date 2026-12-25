// The homepage REPL: a terminal-style window over js/diamond-wasm.js. The WebAssembly module is
// fetched when the page is idle (or on first interaction), never blocking first paint.
import { DiamondRepl } from './diamond-wasm.js';
import { EXAMPLES } from './repl-examples.js';

// Until the visitor selects or types in the input, the REPL plays its examples in turn, as if
// each chip were clicked, with this long a pause after each one to read it.
const ROTATE_PAUSE = 7000;

const root = document.querySelector('[data-repl]');
if (root) {
  const scrollback = root.querySelector('[data-repl-scrollback]');
  const form = root.querySelector('[data-repl-form]');
  const input = root.querySelector('[data-repl-input]');
  const promptEl = root.querySelector('[data-repl-prompt]');
  const statusEl = root.querySelector('[data-repl-status]');
  const highlightEl = root.querySelector('[data-repl-highlight]');
  const listEl = root.querySelector('[data-repl-completions]');
  const history = [];
  let cursor = 0;
  let repl = null;
  let loading = null;
  let busy = false;
  // Where printed lines go: the scrollback, or the current narrated step's group inside it.
  let sink = scrollback;
  // Set once the visitor types in the input, so the rotation never replaces their work.
  let touched = false;

  // Coloured text for source, from the lexer inside the module.
  const colored = (instance, text) => {
    const fragment = document.createDocumentFragment();
    for (const segment of instance.highlight(text)) {
      if (!segment.cls) { fragment.append(segment.text); continue; }
      const span = document.createElement('span');
      span.className = segment.cls;
      span.textContent = segment.text;
      fragment.append(span);
    }
    return fragment;
  };

  // Completion: candidates for the word before the caret, from the same engine as the terminal
  // REPL's Tab key. The best match shows as faint text after the caret and a short list opens
  // when there are several. Tab (or the right arrow at the end of the input) takes the selected
  // one, the up and down arrows move through the list, Escape closes it.
  const MAX_LISTED = 6;
  let completion = null;          // { value, prefix, labels, selected } for the text it was computed from
  let completionTimer = 0;

  const ghostText = () => {
    if (!completion || input.value !== completion.value) return '';
    return completion.labels[completion.selected].slice(completion.prefix.length);
  };

  // Repaints the layer behind the input. It wraps exactly as the textarea does and sets the
  // field's height, so a long line or an added line grows the field instead of running off it.
  const paint = () => {
    if (!repl || !highlightEl) return;
    const content = colored(repl, input.value);
    const ghost = ghostText();
    if (ghost) {
      const span = document.createElement('span');
      span.className = 'repl-ghost';
      span.textContent = ghost;
      content.append(span);
    }
    // A trailing newline draws no row of its own; give the empty last line something to hold.
    if (input.value.endsWith('\n')) content.append('​');
    highlightEl.replaceChildren(content);
  };

  const renderList = () => {
    if (!listEl) return;
    const open = completion && input.value === completion.value && completion.labels.length > 1;
    listEl.hidden = !open;
    input.setAttribute('aria-expanded', String(Boolean(open)));
    if (!open) { input.removeAttribute('aria-activedescendant'); return; }
    const { labels, selected, prefix } = completion;
    input.setAttribute('aria-activedescendant', `repl-option-${selected}`);
    // A window of the list that always contains the selection.
    const from = Math.min(Math.max(0, selected - MAX_LISTED + 1), Math.max(0, labels.length - MAX_LISTED));
    listEl.replaceChildren(...labels.slice(from, from + MAX_LISTED).map((label, offset) => {
      const item = document.createElement('li');
      item.className = 'repl-completion' + (from + offset === selected ? ' is-selected' : '');
      item.setAttribute('role', 'option');
      item.id = `repl-option-${from + offset}`;
      item.setAttribute('aria-selected', String(from + offset === selected));
      const typed = document.createElement('b');
      typed.textContent = prefix;
      item.append(typed, label.slice(prefix.length));
      item.addEventListener('pointerdown', (event) => {
        event.preventDefault();
        completion.selected = from + offset;
        accept();
      });
      return item;
    }));
    // Lines the list up with the word being completed, on whichever row of the last line it
    // wrapped onto (the input is monospace and breaks at any character, so a row holds a fixed
    // number of characters).
    const columns = Math.max(1, Math.floor(input.clientWidth / charWidth()));
    const lastLine = input.value.slice(input.value.lastIndexOf('\n') + 1);
    listEl.style.left = `${(lastLine.length - prefix.length) % columns}ch`;
  };

  let measuredCharWidth = 0;
  const charWidth = () => {
    if (!measuredCharWidth) {
      const probe = document.createElement('span');
      probe.textContent = '0'.repeat(100);
      probe.style.cssText = 'position:absolute;visibility:hidden;white-space:pre';
      highlightEl.parentNode.append(probe);
      measuredCharWidth = probe.getBoundingClientRect().width / 100 || 8;
      probe.remove();
    }
    return measuredCharWidth;
  };

  const clearCompletion = () => {
    clearTimeout(completionTimer);
    completion = null;
    renderList();
    paint();
  };

  const accept = () => {
    const ghost = ghostText();
    if (!ghost) return false;
    input.value += ghost;
    clearCompletion();
    input.focus();
    return true;
  };

  const requestCompletion = () => {
    clearTimeout(completionTimer);
    const value = input.value;
    const typed = /[A-Za-z0-9_]*$/.exec(value)[0];
    if (!repl || input.selectionStart !== value.length || input.selectionEnd !== value.length
        || !(typed || value.endsWith('.'))) {
      if (completion && completion.value !== value) clearCompletion();
      return;
    }
    // Compiling the session takes a few tens of milliseconds, so wait for a pause in typing.
    completionTimer = setTimeout(() => {
      if (input.value !== value || busy) return;
      let result;
      try { result = repl.complete(value); } catch { return; }
      // Shortest first, so the faint text is the least surprising; nothing to add is no candidate.
      const labels = [...new Set(result.labels)].filter((label) => label.length > result.prefix.length)
        .sort((a, b) => a.length - b.length || (a < b ? -1 : 1));
      completion = labels.length ? { value, prefix: result.prefix, labels, selected: 0 } : null;
      renderList();
      paint();
    }, 90);
  };

  const scrollToEnd = () => { scrollback.scrollTop = scrollback.scrollHeight; };

  const print = (text, className = '') => {
    const line = document.createElement('div');
    line.className = 'repl-line ' + className;
    line.textContent = text;
    sink.append(line);
    scrollToEnd();
  };

  const load = () => {
    if (loading) return loading;
    statusEl.textContent = 'Loading the interpreter…';
    // The cuts the REPL can `require_cut` (tools/bundle_cuts.mjs lists them), fetched beside the module.
    const cuts = fetch(new URL('../wasm/cuts.json', import.meta.url))
      .then((response) => (response.ok ? response.json() : {}))
      .catch(() => ({}));
    loading = Promise.all([DiamondRepl.load(new URL('../wasm/diamond.wasm', import.meta.url)), cuts])
      .then(([instance, files]) => {
        for (const [path, text] of Object.entries(files)) instance.addFile(path, text);
        repl = instance;
        statusEl.textContent = 'Nothing you type leaves this page. Shift+Enter adds a line.';
        input.disabled = false;
        return instance;
      })
      .catch((error) => {
        statusEl.textContent = 'The in-browser REPL could not start (' + (error.message || error) + ').';
        input.disabled = true;
        throw error;
      });
    return loading;
  };

  // Shows a line in the scrollback as typed at the current prompt.
  const echo = (instance, line) => {
    const row = document.createElement('div');
    row.className = 'repl-line repl-echo';
    const prompt = document.createElement('span');
    prompt.className = 'repl-prompt';
    prompt.textContent = promptEl.textContent;
    row.append(prompt, colored(instance, line));
    sink.append(row);
  };

  const submitLine = (instance, line) => {
    echo(instance, line);
    try {
      const result = instance.submit(line);
      if (result.kind === 'ok' && result.text) print(result.text);
      else if (result.kind === 'error') {
        if (result.output) print(result.output.replace(/\n$/, ''));
        print(result.text, 'repl-error');
      }
    } catch (error) {
      print(String(error.message || error), 'repl-error');
    }
    promptEl.textContent = instance.prompt;
    scrollToEnd();
  };

  // Runs the input's text: each line in turn, as if typed and entered one by one, so an
  // unfinished entry continues at the `...` prompt just as in the terminal.
  const submitText = async (text) => {
    const instance = repl || await load().catch(() => null);
    if (!instance) return;
    for (const line of text.replace(/\r\n?/g, '\n').split('\n')) submitLine(instance, line);
  };

  const run = async (text) => {
    if (text.trim()) { history.push(text); cursor = history.length; }
    busy = true;
    await submitText(text);
    busy = false;
  };

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (busy) return;
    touched = true;
    const text = input.value;
    input.value = '';
    clearCompletion();
    await run(text);
    paint();
    input.focus();
  });

  for (const type of ['scroll', 'keyup', 'click']) input.addEventListener(type, paint);

  input.addEventListener('input', (event) => {
    touched = true;
    // A phone keyboard's Enter can arrive as an inserted line break with no Enter keydown to
    // catch. It submits, as Enter does; Shift+Enter is handled below and never gets here.
    if (event.inputType === 'insertLineBreak') {
      const at = input.selectionStart;
      if (input.value[at - 1] === '\n') input.value = input.value.slice(0, at - 1) + input.value.slice(at);
      form.requestSubmit();
      return;
    }
    if (completion && input.value !== completion.value) completion = null;
    renderList();
    paint();
    requestCompletion();
  });
  input.addEventListener('blur', () => { if (completion) clearCompletion(); });

  // Whether the caret is on the input's first or last line: the arrows step through history
  // only from there, and otherwise move between the lines being written.
  const onFirstLine = () => !input.value.slice(0, input.selectionStart).includes('\n');
  const onLastLine = () => !input.value.slice(input.selectionEnd).includes('\n');

  input.addEventListener('keydown', (event) => {
    // Typing (not just tabbing through the page) ends the rotation.
    if (event.key !== 'Tab' && !['Shift', 'Control', 'Alt', 'Meta'].includes(event.key)) touched = true;
    if (narration) { narration.fast = true; event.preventDefault(); return; }
    if (event.key === 'Enter' && !event.isComposing) {
      event.preventDefault();
      if (event.shiftKey) {
        input.setRangeText('\n', input.selectionStart, input.selectionEnd, 'end');
        clearCompletion();
        return;
      }
      form.requestSubmit();
      return;
    }
    if (completion && input.value === completion.value) {
      const count = completion.labels.length;
      if (event.key === 'Tab' || (event.key === 'ArrowRight' && input.selectionStart === input.value.length)) {
        if (accept()) event.preventDefault();
        return;
      }
      if (event.key === 'Escape') { clearCompletion(); event.preventDefault(); return; }
      if (count > 1 && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
        completion.selected = (completion.selected + (event.key === 'ArrowDown' ? 1 : count - 1)) % count;
        renderList();
        paint();
        event.preventDefault();
        return;
      }
    }
    if (event.key === 'ArrowUp' && cursor > 0 && onFirstLine()) {
      cursor--; input.value = history[cursor]; clearCompletion(); event.preventDefault();
    } else if (event.key === 'ArrowDown' && cursor < history.length && onLastLine()) {
      cursor++; input.value = history[cursor] ?? ''; clearCompletion(); event.preventDefault();
    }
  });

  // Narrated examples. Each step's note appears in a bubble, then its code is typed into the
  // input and run, its lines and output collected under the bubble. A key press, a click in
  // the window or another example finishes the rest at once; so does reduced motion.
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let narration = null;             // { fast } while an example plays
  let playing = Promise.resolve();

  const pause = (ms) => (narration.fast ? Promise.resolve() : new Promise((resolve) => setTimeout(resolve, ms)));

  const typeOut = async (code) => {
    // About 25 ms a character, but no step takes much over a second to type.
    const delay = Math.min(25, 1100 / code.length);
    for (const char of code) {
      if (narration.fast) break;
      input.value += char;
      paint();
      await pause(delay);
    }
    input.value = code;
    paint();
  };

  const playStep = async (instance, step) => {
    const group = document.createElement('div');
    group.className = 'repl-step';
    const note = document.createElement('p');
    note.className = 'repl-note';
    note.textContent = step.note;
    group.append(note);
    scrollback.append(group);
    scrollToEnd();
    // Time to read the note before the code arrives.
    await pause(Math.min(2200, 500 + step.note.length * 18));
    await typeOut(step.code);
    await pause(250);
    input.value = '';
    paint();
    sink = group;
    for (const line of step.code.split('\n')) submitLine(instance, line);
    sink = scrollback;
    await pause(600);
  };

  // The chip of the example playing, or of the last one played, stays highlighted.
  const chips = [...root.querySelectorAll('[data-repl-example]')];
  let current = null;
  const highlight = (id) => {
    current = id;
    for (const chip of chips) {
      const on = chip.dataset.replExample === id;
      chip.classList.toggle('is-active', on);
      chip.setAttribute('aria-pressed', String(on));
    }
  };

  const play = (id, { instantly = false } = {}) => {
    const example = EXAMPLES.find((each) => each.id === id);
    if (!example) return playing;
    if (narration) narration.fast = true;
    clearTimeout(rotateTimer);
    heldForHover = false;
    playing = playing.then(async () => {
      const instance = repl || await load().catch(() => null);
      if (!instance) return;
      busy = true;
      highlight(id);
      narration = { fast: instantly || reducedMotion.matches };
      input.value = '';
      clearCompletion();
      instance.reset();
      promptEl.textContent = instance.prompt;
      scrollback.textContent = '';
      for (const step of example.steps) await playStep(instance, step);
      narration = null;
      busy = false;
      // Shown all at once, an example reads best from its beginning.
      if (instantly) scrollback.scrollTop = 0;
      rotate();
    });
    return playing;
  };

  // The rotation: after each example, the next one plays, until the visitor selects or types in
  // the input. It waits while the REPL is scrolled out of view and while the tab is hidden, and
  // it doesn't run at all with reduced motion. A pointer over the REPL earns each example one
  // extra pause, no more: a mouse simply left resting on the window must not stop the rotation.
  let rotateTimer = 0;
  let hovered = false;
  let heldForHover = false;
  let visible = true;
  const rotate = () => {
    clearTimeout(rotateTimer);
    if (touched || reducedMotion.matches) return;
    rotateTimer = setTimeout(() => {
      if (touched) return;
      if (busy || !visible || document.hidden) { rotate(); return; }
      if (hovered && !heldForHover) { heldForHover = true; rotate(); return; }
      heldForHover = false;
      const next = (EXAMPLES.findIndex((each) => each.id === current) + 1) % EXAMPLES.length;
      play(EXAMPLES[next].id);
    }, ROTATE_PAUSE);
  };
  root.addEventListener('pointerenter', () => { hovered = true; });
  root.addEventListener('pointerleave', () => { hovered = false; });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; }).observe(root);
  }

  // Selecting the input stops the rotation at once: an example being typed finishes instantly,
  // so the field is the visitor's. The focus a chip click gives the input afterwards doesn't count.
  let focusingForChip = false;
  const stopRotation = () => {
    if (focusingForChip) return;
    touched = true;
    clearTimeout(rotateTimer);
    if (narration) narration.fast = true;
  };
  form.addEventListener('pointerdown', stopRotation);
  input.addEventListener('focus', stopRotation);

  for (const chip of chips) {
    chip.addEventListener('click', async () => {
      await play(chip.dataset.replExample);
      focusingForChip = true;
      input.focus();
      focusingForChip = false;
    });
  }
  scrollback.addEventListener('pointerdown', () => { if (narration) narration.fast = true; });

  root.addEventListener('pointerdown', () => load().catch(() => {}), { once: true });
  input.addEventListener('focus', () => load().catch(() => {}), { once: true });
  // The first example plays, typed out like the rest, once the interpreter has loaded. With
  // reduced motion it is shown all at once.
  const idle = window.requestIdleCallback || ((callback) => setTimeout(callback, 1500));
  idle(() => load()
    .then(() => { if (!touched && !current) return play(EXAMPLES[0].id, { instantly: reducedMotion.matches }); })
    .catch(() => {}));
}
