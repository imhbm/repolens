// Simple test to see if the server crashes
import { spawn } from 'child_process';

const proc = spawn('npx', ['tsx', 'server/index.ts'], {
  cwd: 'd:\\2025\\repolens',
  env: { ...process.env, NODE_ENV: 'development' },
  stdio: 'inherit',
  shell: true
});

proc.on('error', (err) => {
  console.error('Failed to start server:', err);
});

proc.on('exit', (code, signal) => {
  console.log(`Server process exited with code ${code} and signal ${signal}`);
});

// Keep alive
setTimeout(() => {
  console.log('Test timeout - server should still be running');
}, 10000);
