// Screens are built from the kit (src/scss/_kit.scss, src/app/ui): their stylesheets lay out their
// own content but never set shadows, radii or literal colours. The app shell (layout/) is exempt.
// Run: npm run lint:styles
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const roots = ['src/app/component', 'src/auth/component'];
const exempt = /\/layout\//;
const banned = [
  [/box-shadow/, 'box-shadow (use .card / .list-card)'],
  [/border-radius/, 'border-radius (use .card / .list-card or a kit component)'],
  [/#[0-9a-f]{3,8}\b|\b(rgba?|hsla?)\(/i, 'a literal colour (use a $color-* token)'],
];

const problems = [];
for (const root of roots) {
  for (const file of readdirSync(root, { recursive: true })) {
    const path = join(root, file);
    if (!path.endsWith('.scss') || exempt.test(path)) continue;
    readFileSync(path, 'utf8').split('\n').forEach((line, i) => {
      const code = line.replace(/\/\/.*/, '');
      for (const [pattern, why] of banned) {
        if (pattern.test(code)) problems.push(`${path}:${i + 1}: ${why}`);
      }
    });
  }
}
if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
