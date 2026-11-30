// splitLines(): highlighted HTML -> one string per line, spans closed and reopened.

QUnit.test('splitLines: plain lines, empty lines, trailing newline', assert => {
  assert.deepEqual(splitLines('a\n\nb\n'), ['a', '', 'b', '']);
});

QUnit.test('splitLines: a span across a newline is closed and reopened', assert => {
  assert.deepEqual(splitLines('<span class="s">"a\nb"</span>x'), ['<span class="s">"a</span>', '<span class="s">b"</span>x']);
});

QUnit.test('splitLines: nested spans', assert => {
  assert.deepEqual(splitLines('<span class="a"><span class="b">x\ny</span></span>'), [
    '<span class="a"><span class="b">x</span></span>',
    '<span class="a"><span class="b">y</span></span>',
  ]);
});
