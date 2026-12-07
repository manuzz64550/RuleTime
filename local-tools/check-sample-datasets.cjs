const { spawnSync } = require('node:child_process');
const { mkdtempSync, rmSync, writeFileSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join, delimiter } = require('node:path');

const root = join(__dirname, '..');
const out = mkdtempSync(join(tmpdir(), 'ruletime-sample-test-'));
try {
  writeFileSync(join(out, 'package.json'), '{"type":"commonjs"}');
  const compiler = require.resolve('typescript/bin/tsc');
  const compile = spawnSync(process.execPath, [compiler, '-p', 'local-tools/tsconfig.json', '--outDir', out], { cwd: root, stdio: 'inherit' });
  if (compile.error) throw compile.error;
  if (compile.status !== 0) process.exitCode = compile.status || 1;
  else {
    const test = spawnSync(process.execPath, [join(out, 'local-tools', 'sample-dataset-smoke.js')], {
      cwd: root,
      stdio: 'inherit',
      env: { ...process.env, NODE_PATH: [join(root, 'node_modules'), process.env.NODE_PATH].filter(Boolean).join(delimiter) },
    });
    if (test.error) throw test.error;
    process.exitCode = test.status ?? 1;
  }
} finally {
  rmSync(out, { recursive: true, force: true });
}
