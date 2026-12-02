/**
 * Regression for #5: expo-router parses deep-link query strings with
 * query-string@7, which used to pull in decode-uri-component@0.2.2
 * (GHSA-qr28-fpjm-wq7f, GHSA-vcc3-ghjq-m6fr). The workspace overrides it to
 * the ESM-only 0.5.1 and patches query-string to read the `.default` export.
 */
import path from 'node:path';

const routerDir = path.dirname(require.resolve('expo-router/package.json'));
const queryString = require(require.resolve('query-string', { paths: [routerDir] }));
const { getStateFromPath } = require(
  path.join(routerDir, 'build/react-navigation/core/getStateFromPath'),
);

describe('deep-link query decoding', () => {
  it('resolves the patched decode-uri-component through expo-router', () => {
    const decoderEntry = require.resolve('decode-uri-component', {
      paths: [path.dirname(require.resolve('query-string', { paths: [routerDir] }))],
    });
    expect(decoderEntry).toContain('decode-uri-component@0.5.1');
  });

  it('decodes join-link params, including malformed percent runs', () => {
    expect({ ...queryString.parse('?code=ABC234&x=%E2%9C%93&bad=%ZZ%') }).toEqual({
      code: 'ABC234',
      x: '✓',
      bad: '%ZZ%',
    });
  });

  it('parses a join deep link into route state', () => {
    const state = getStateFromPath('join/ABC234?ref=%E2%9C%93');
    const join = state?.routes[0];
    expect(join?.name).toBe('join');
    expect(join?.state?.routes[0]).toMatchObject({ name: 'ABC234', params: { ref: '✓' } });
  });

  it('handles a long crafted percent-encoded link quickly', () => {
    const crafted = '?a=' + '%'.repeat(50_000) + '%C3'.repeat(20_000);
    const start = Date.now();
    queryString.parse(crafted);
    expect(Date.now() - start).toBeLessThan(1000);
  });
});
