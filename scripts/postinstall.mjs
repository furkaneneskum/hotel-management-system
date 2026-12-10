#!/usr/bin/env node
'use strict';

import fs from 'fs';
import path from 'path';
import { spawnSync } from 'child_process';
import { fileURLToPath } from 'url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const exe = path.join(root, 'node_modules', 'electron', 'dist', 'electron.exe');
const pathTxt = path.join(root, 'node_modules', 'electron', 'path.txt');
const installJs = path.join(root, 'node_modules', 'electron', 'install.js');

function writePathTxt() {
  if (fs.existsSync(exe)) {
    fs.writeFileSync(pathTxt, 'electron.exe', 'utf8');
  }
}

if (fs.existsSync(exe)) {
  writePathTxt();
  process.exit(0);
}

if (fs.existsSync(installJs)) {
  const run = spawnSync(process.execPath, [installJs], { cwd: root, stdio: 'inherit' });
  if (run.status === 0 && fs.existsSync(exe)) {
    writePathTxt();
    process.exit(0);
  }
}

writePathTxt();
process.exit(0);