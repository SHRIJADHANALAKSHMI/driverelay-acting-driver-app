import { describe, expect, it } from 'vitest';
import { notifyUnauthorized, registerUnauthorizedHandler } from './authSession';

describe('auth session', () => {
  it('notifies the auth context when an API request is unauthorized', () => {
    let calls = 0;
    const unregister = registerUnauthorizedHandler(() => {
      calls += 1;
    });

    notifyUnauthorized();
    unregister();

    expect(calls).toBe(1);
  });
});
