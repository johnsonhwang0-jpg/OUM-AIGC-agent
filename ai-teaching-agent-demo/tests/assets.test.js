import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('the demo cache-busts its stylesheet during active prototyping', async () => {
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');

  assert.match(html, /styles\.css\?v=\d{8}-\d+/);
});
