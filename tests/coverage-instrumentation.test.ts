/**
 * @jest-environment node
 */
import { createRequire } from 'module';

// `jest --coverage` instruments through babel-plugin-istanbul, which loads
// test-exclude, which calls `promisify(require('glob'))` as it loads. An
// override that hands test-exclude a glob major whose export is not a function
// (glob 14) breaks coverage, and no script runs coverage to notice. Walk the
// chain Jest itself loads, so the test reaches the copy coverage would use.
function requireThrough(chain: string[]): unknown {
  let req = createRequire(__filename);
  for (const name of chain.slice(0, -1)) {
    req = createRequire(req.resolve(`${name}/package.json`));
  }
  return req(chain[chain.length - 1]);
}

describe('jest coverage instrumentation', () => {
  it("loads test-exclude through Jest's own dependency chain and asks it what to instrument", () => {
    const TestExclude = requireThrough([
      'jest',
      '@jest/core',
      '@jest/transform',
      'babel-plugin-istanbul',
      'test-exclude',
    ]) as new (options: { cwd: string }) => { shouldInstrument(filename: string): boolean };

    const exclude = new TestExclude({ cwd: process.cwd() });
    expect(exclude.shouldInstrument(`${process.cwd()}/src/a.ts`)).toBe(true);
  });
});
