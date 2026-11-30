// extOf() and findLanguage(): picking the highlight.js language for a file.

QUnit.test('extOf: lower-cased last extension, empty without one', assert => {
  assert.deepEqual(extOf('app.PY'), 'py');
  assert.deepEqual(extOf('archive.tar.gz'), 'gz');
  assert.deepEqual(extOf('Dockerfile'), '');
});

QUnit.test('findLanguage: bundled languages by extension', async assert => {
  assert.deepEqual(await findLanguage('app.py'), 'py');
  assert.deepEqual(await findLanguage('main.rs'), 'rs');
});

QUnit.test('findLanguage: files known by name', async assert => {
  assert.deepEqual(await findLanguage('Makefile'), 'makefile');
  assert.deepEqual(await findLanguage('Dockerfile'), 'dockerfile');
});

QUnit.test('findLanguage: extra languages load on demand', async assert => {
  assert.deepEqual(await findLanguage('demo.ex'), 'ex');
  assert.ok(hljs.getLanguage('elixir'), 'Elixir grammar not loaded');
});

QUnit.test('findLanguage: unknown type gives null', async assert => {
  assert.deepEqual(await findLanguage('notes.nosuchlang'), null);
});
