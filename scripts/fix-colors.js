#!/usr/bin/env node

import { readFileSync, writeFileSync } from 'fs';
import { glob } from 'glob';
import path from 'path';

const replacements = [
  // Replace #FFD700 (bright gold) with design system colors
  { from: /text-\[#FFD700\]/g, to: 'text-sunflower-gold' },
  { from: /border-\[#FFD700\]/g, to: 'border-sunflower-gold' },
  { from: /focus:border-\[#FFD700\]/g, to: 'focus:border-sunflower-gold' },
  { from: /border-b-2 border-\[#FFD700\]/g, to: 'border-b-2 border-sunflower-gold' },
  { from: /h-5 w-5 text-\[#FFD700\]/g, to: 'h-5 w-5 text-sunflower-gold' },
  // Replace inline style colors with CSS variables
  { from: /rgb\(234, 179, 8\)/g, to: 'rgb(var(--sunflower-primary))' },
  { from: /rgb\(254, 252, 245\)/g, to: 'rgb(var(--bg-cream))' },
  { from: /rgb\(73, 38, 16\)/g, to: 'rgb(var(--text-brown-dark))' },
  { from: /rgb\(120, 63, 33\)/g, to: 'rgb(var(--text-brown-medium))' },
  { from: /rgb\(180, 120, 80\)/g, to: 'rgb(var(--text-tan))' },
];

const componentFiles = glob.sync('src/renderer/components/**/*.tsx');

let totalReplacements = 0;

componentFiles.forEach(file => {
  try {
    let content = readFileSync(file, 'utf8');
    let fileReplacements = 0;
    
    replacements.forEach(({ from, to }) => {
      const matches = content.match(from);
      if (matches) {
        content = content.replace(from, to);
        fileReplacements += matches.length;
      }
    });
    
    if (fileReplacements > 0) {
      writeFileSync(file, content, 'utf8');
      console.log(`✓ ${file}: ${fileReplacements} replacements`);
      totalReplacements += fileReplacements;
    }
  } catch (error) {
    console.error(`Error processing ${file}:`, error.message);
  }
});

console.log(`\nTotal replacements: ${totalReplacements}`);

