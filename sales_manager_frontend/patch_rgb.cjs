const fs = require('fs');
const path = require('path');

const srcDir = path.join(__dirname, 'src');

const replacements = [
  ['245,166,35', '239,145,33'], // amber shadow RGB
];

function walkFiles(dir, cb) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkFiles(full, cb);
    else if (entry.name.endsWith('.jsx') || entry.name.endsWith('.js') || entry.name.endsWith('.css')) cb(full);
  }
}

walkFiles(srcDir, (file) => {
  let content = fs.readFileSync(file, 'utf8');
  let original = content;

  for (const [from, to] of replacements) {
    content = content.split(from).join(to);
  }

  if (content !== original) {
    fs.writeFileSync(file, content, 'utf8');
    console.log('Patched RGB:', path.relative(srcDir, file));
  }
});

const twPath = path.join(__dirname, 'tailwind.config.js');
if (fs.existsSync(twPath)) {
  let twContent = fs.readFileSync(twPath, 'utf8');
  let twOriginal = twContent;
  for (const [from, to] of replacements) {
    twContent = twContent.split(from).join(to);
  }
  if (twContent !== twOriginal) {
    fs.writeFileSync(twPath, twContent, 'utf8');
    console.log('Patched RGB: tailwind.config.js');
  }
}
