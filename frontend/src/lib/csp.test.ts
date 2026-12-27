import { describe, expect, it } from 'vitest';
import html from '../../index.html?raw';
import headers from '../../security-headers.conf?raw';

/**
 * The inline theme script runs only because the policy names its hash.
 * Editing one without the other would block it in production alone, where it
 * shows up as a flash of the wrong theme on every load.
 */
describe('Content-Security-Policy', () => {
  it('allows exactly the inline scripts index.html has', async () => {
    const inline = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
    const hashes = await Promise.all(
      inline.map(async ([, body]) => {
        const digest = await crypto.subtle.digest(
          'SHA-256',
          new TextEncoder().encode(body),
        );
        return `sha256-${btoa(String.fromCharCode(...new Uint8Array(digest)))}`;
      }),
    );
    expect(headers.match(/sha256-[A-Za-z0-9+/=]+/g)).toEqual(hashes);
  });
});
