import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findExistingComment } from '../run-quality-gates.mjs';

test('findExistingComment: paginates until it finds the commitperclip comment', async () => {
  const seenPaths = [];
  const comment = await findExistingComment(async (path) => {
    seenPaths.push(path);
    if (path.endsWith('page=1')) {
      return Array.from({ length: 100 }, (_, index) => ({
        id: index + 1,
        user: { login: 'someone-else' },
        body: 'unrelated',
      }));
    }
    if (path.endsWith('page=2')) {
      return [{
        id: 200,
        user: { login: 'commitperclip[bot]' },
        body: 'Looks good.\n\n— commitperclip',
      }];
    }
    return [];
  }, 'token', 'paperclipai/paperclip', 6469);

  assert.equal(comment.id, 200);
  assert.deepEqual(seenPaths, [
    '/repos/paperclipai/paperclip/issues/6469/comments?per_page=100&page=1',
    '/repos/paperclipai/paperclip/issues/6469/comments?per_page=100&page=2',
  ]);
});

test('findExistingComment: returns null when no signed comment exists', async () => {
  const comment = await findExistingComment(async () => ([
    {
      id: 1,
      user: { login: 'commitperclip[bot]' },
      body: 'Unsigned status update',
    },
  ]), 'token', 'paperclipai/paperclip', 6469);

  assert.equal(comment, null);
});

test('summary reporting records failures without reading or writing PR comments', async () => {
  const { reportQualityGates } = await import('../run-quality-gates.mjs');
  const { mkdtempSync, readFileSync, rmSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const { join } = await import('node:path');
  const dir = mkdtempSync(join(tmpdir(), 'quality-summary-'));
  try {
    const summaryPath = join(dir, 'summary');
    let comments = 0;
    const reportComment = async () => { comments += 1; };
    await reportQualityGates({ mode: 'summary', summaryPath, body: 'Missing tests', reportComment });
    assert.equal(readFileSync(summaryPath, 'utf8'), 'Missing tests\n');
    assert.equal(comments, 0);
    await reportQualityGates({ mode: 'comment', body: 'Missing tests', reportComment });
    assert.equal(comments, 1);
    await assert.rejects(reportQualityGates({ mode: 'summary', reportComment }), /GITHUB_STEP_SUMMARY/);
    await assert.rejects(reportQualityGates({ mode: 'typo', reportComment }), /Unknown quality report mode/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
