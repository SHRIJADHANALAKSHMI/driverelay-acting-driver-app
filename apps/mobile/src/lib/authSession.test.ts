import test from 'node:test';
import assert from 'node:assert/strict';
import { notifyUnauthorized, registerUnauthorizedHandler } from './authSession';

test('notifies the auth context when an API request is unauthorized', () => {
  let calls = 0;
  const unregister = registerUnauthorizedHandler(() => { calls += 1; });

  notifyUnauthorized();
  unregister();

  assert.equal(calls, 1);
});
