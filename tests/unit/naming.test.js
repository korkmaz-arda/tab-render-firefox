// classify(): Markdown or code, and which folder. freePath(): names on clashes.

test('classify: Markdown by extension or by MIME type', () => {
  eq(classify('README.md', 'text/plain'), { isMd: true, name: 'README', category: 'md' });
  eq(classify('notes.txt', 'text/markdown'), { isMd: true, name: 'notes.txt', category: 'md' });
});

test('classify: code by extension, "other" without one', () => {
  eq(classify('app.py', 'text/x-python'), { isMd: false, name: 'app.py', category: 'py' });
  eq(classify('Dockerfile', 'text/plain'), { isMd: false, name: 'Dockerfile', category: 'other' });
  eq(classify('lib.C++', 'text/plain').category, 'c');
});

const DIR = 'tab-render/md';
const A = 'file:///home/u/proj-a/README.md';
const B = 'file:///home/u/proj-b/README.md';

test('freePath: plain name when free', () => {
  eq(freePath(DIR, 'README', A, {}), `${DIR}/README.html`);
});

test('freePath: the same source keeps its name', () => {
  eq(freePath(DIR, 'README', A, { [`${DIR}/README.html`]: { src: A } }), `${DIR}/README.html`);
});

test('freePath: a clash adds the parent folder', () => {
  eq(freePath(DIR, 'README', B, { [`${DIR}/README.html`]: { src: A } }), `${DIR}/proj-b__README.html`);
});

test('freePath: a second clash goes one folder further up', () => {
  const files = { [`${DIR}/README.html`]: { src: A }, [`${DIR}/proj-b__README.html`]: { src: B } };
  eq(freePath(DIR, 'README', 'file:///x/proj-b/README.md', files), `${DIR}/x__proj-b__README.html`);
});

test('freePath: when every name is taken, the longest one is reused', () => {
  const files = { [`${DIR}/README.html`]: { src: A }, [`${DIR}/a__README.html`]: { src: B } };
  eq(freePath(DIR, 'README', 'file:///a/README.md', files), `${DIR}/a__README.html`);
});

test('freePath: a web host counts as a folder; unsafe characters become _', () => {
  const files = { [`${DIR}/README.html`]: { src: A } };
  eq(freePath(DIR, 'README', 'https://example.com:8080/README.md', files), `${DIR}/example.com_8080__README.html`);
});
