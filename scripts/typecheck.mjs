import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

// TypeScript's deeply nested React Native/NativeWind types need more than the
// default V8 stack. Raise the OS stack too, rather than risking a native crash.
const compiler = fileURLToPath(new URL('../node_modules/typescript/bin/tsc', import.meta.url));
const args = ['--stack_size=16384', compiler, '--noEmit'];
const result = process.platform === 'win32'
  ? spawnSync(process.execPath, args, { stdio: 'inherit' })
  : spawnSync('/bin/sh', ['-c', 'ulimit -s 32768 && exec "$@"', 'typecheck', process.execPath, ...args], { stdio: 'inherit' });
if (result.error) console.error(result.error.message);
if (result.signal) console.error(`TypeScript terminated by ${result.signal}`);
process.exit(result.status ?? 1);
