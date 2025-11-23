#!/usr/bin/env node

import { execSync } from 'child_process';
import os from 'os';

const platform = os.platform();

try {
  if (platform === 'win32') {
    // Windows: kill Electron processes
    execSync('taskkill /F /IM electron.exe', { stdio: 'ignore' });
  } else {
    // Unix-like: kill Electron processes
    execSync('pkill -f electron || true', { stdio: 'ignore' });
  }
} catch (error) {
  // Ignore errors (process might not be running)
  process.exit(0);
}

