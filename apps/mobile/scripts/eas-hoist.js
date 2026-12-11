// EAS Build only: Android autolinking is more reliable with a flat (hoisted)
// node_modules under pnpm. Keep the committed workspace on the default linker;
// hoist only on the EAS builder, which builds the mobile app alone.
const fs = require('fs');
const path = require('path');

const file = path.resolve(__dirname, '../../../pnpm-workspace.yaml');
const text = fs.readFileSync(file, 'utf8');
if (!/^nodeLinker:/m.test(text)) {
  fs.writeFileSync(file, `${text.trimEnd()}\n\nnodeLinker: hoisted\n`);
  console.log('eas-hoist: set nodeLinker: hoisted');
}
