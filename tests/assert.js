// Tiny test helper: test(name, fn), eq(actual, expected), ok(value, message).
const tests = [];
const test = (name, fn) => tests.push({ name, fn });
// A test file that fails to load (e.g. a syntax error) counts as a failure, not as no tests.
const loadErrors = [];
window.addEventListener('error', e => loadErrors.push(`${e.filename?.split('/').pop()}: ${e.message}`));

function ok(value, message = 'expected a truthy value') {
  if (!value) throw new Error(message);
}

function eq(actual, expected) {
  const [a, e] = [JSON.stringify(actual), JSON.stringify(expected)];
  if (a !== e) throw new Error(`expected ${e}\n       got ${a}`);
}

// Run every test in order, then publish the results for people (page) and scripts/test.py (#results).
async function runTests() {
  const failed = [...loadErrors];
  for (const t of tests) {
    try { await t.fn(); } catch (e) { failed.push(`${t.name}\n       ${e.message}`); }
  }
  const passed = tests.length - (failed.length - loadErrors.length);
  document.title = failed.length ? `FAIL ${failed.length}/${tests.length}` : `PASS ${passed}`;
  document.getElementById('summary').textContent = `${passed} passed, ${failed.length} failed`;
  document.getElementById('failures').textContent = failed.join('\n\n');
  document.getElementById('results').textContent = JSON.stringify({ passed, failed });
}
