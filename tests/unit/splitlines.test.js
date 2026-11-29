// splitLines(): highlighted HTML -> one string per line, spans closed and reopened.

test('splitLines: plain lines, empty lines, trailing newline', () => {
  eq(splitLines('a\n\nb\n'), ['a', '', 'b', '']);
});

test('splitLines: a span across a newline is closed and reopened', () => {
  eq(splitLines('<span class="s">"a\nb"</span>x'), ['<span class="s">"a</span>', '<span class="s">b"</span>x']);
});

test('splitLines: nested spans', () => {
  eq(splitLines('<span class="a"><span class="b">x\ny</span></span>'), [
    '<span class="a"><span class="b">x</span></span>',
    '<span class="a"><span class="b">y</span></span>',
  ]);
});
