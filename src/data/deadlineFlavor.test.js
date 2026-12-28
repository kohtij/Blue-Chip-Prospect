import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as D from './deadlineFlavor.js';

test("the CHL's deadline is in January, and no line there talks about March", () => {
  for (const set of [D.SUBTITLE, D.OUTLOOK, D.SEASON, D.CONTRACT, D.RUMOUR, D.STAKES]) for (const pool of Object.values(set)) {
    const lines = D.inJanuary(pool);
    assert.ok(lines.length >= 2);
    assert.doesNotMatch(JSON.stringify(lines), /March|handful of games|few games left/);
  }
});
