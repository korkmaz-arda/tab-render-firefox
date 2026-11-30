// classify(): Markdown or code, and which folder. freePath(): names on clashes.

QUnit.test('classify: Markdown by extension or by MIME type', assert => {
  assert.deepEqual(classify('README.md', 'text/plain'), { isMd: true, name: 'README', category: 'md' });
  assert.deepEqual(classify('notes.txt', 'text/markdown'), { isMd: true, name: 'notes.txt', category: 'md' });
});

QUnit.test('classify: code by extension, "other" without one', assert => {
  assert.deepEqual(classify('app.py', 'text/x-python'), { isMd: false, name: 'app.py', category: 'py' });
  assert.deepEqual(classify('Dockerfile', 'text/plain'), { isMd: false, name: 'Dockerfile', category: 'other' });
  assert.deepEqual(classify('lib.C++', 'text/plain').category, 'c');
});

const DIR = 'tab-render/md';
const A = 'file:///home/u/proj-a/README.md';
const B = 'file:///home/u/proj-b/README.md';

QUnit.test('freePath: plain name when free', assert => {
  assert.deepEqual(freePath(DIR, 'README', A, {}), `${DIR}/README.html`);
});

QUnit.test('freePath: the same source keeps its name', assert => {
  assert.deepEqual(freePath(DIR, 'README', A, { [`${DIR}/README.html`]: { src: A } }), `${DIR}/README.html`);
});

QUnit.test('freePath: a clash adds the parent folder', assert => {
  assert.deepEqual(freePath(DIR, 'README', B, { [`${DIR}/README.html`]: { src: A } }), `${DIR}/proj-b__README.html`);
});

QUnit.test('freePath: a second clash goes one folder further up', assert => {
  const files = { [`${DIR}/README.html`]: { src: A }, [`${DIR}/proj-b__README.html`]: { src: B } };
  assert.deepEqual(freePath(DIR, 'README', 'file:///x/proj-b/README.md', files), `${DIR}/x__proj-b__README.html`);
});

QUnit.test('freePath: when every name is taken, the longest one is reused', assert => {
  const files = { [`${DIR}/README.html`]: { src: A }, [`${DIR}/a__README.html`]: { src: B } };
  assert.deepEqual(freePath(DIR, 'README', 'file:///a/README.md', files), `${DIR}/a__README.html`);
});

QUnit.test('freePath: a web host counts as a folder; unsafe characters become _', assert => {
  const files = { [`${DIR}/README.html`]: { src: A } };
  assert.deepEqual(freePath(DIR, 'README', 'https://example.com:8080/README.md', files), `${DIR}/example.com_8080__README.html`);
});
