// extOf() and findLanguage(): picking the highlight.js language for a file.

test('extOf: lower-cased last extension, empty without one', () => {
  eq(extOf('app.PY'), 'py');
  eq(extOf('archive.tar.gz'), 'gz');
  eq(extOf('Dockerfile'), '');
});

test('findLanguage: bundled languages by extension', async () => {
  eq(await findLanguage('app.py'), 'py');
  eq(await findLanguage('main.rs'), 'rs');
});

test('findLanguage: files known by name', async () => {
  eq(await findLanguage('Makefile'), 'makefile');
  eq(await findLanguage('Dockerfile'), 'dockerfile');
});

test('findLanguage: extra languages load on demand', async () => {
  eq(await findLanguage('demo.ex'), 'ex');
  ok(hljs.getLanguage('elixir'), 'Elixir grammar not loaded');
});

test('findLanguage: unknown type gives null', async () => {
  eq(await findLanguage('notes.nosuchlang'), null);
});
