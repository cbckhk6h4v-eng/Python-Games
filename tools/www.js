// Copies the website's files into www/, which is what goes inside the iPhone and Android apps.
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..'), out = path.join(root, 'www');
const files = eval(fs.readFileSync(path.join(root, 'sw.js'), 'utf8').match(/const FILES = (\[[^\]]*\])/)[1]).map(f => f === './' ? 'index.html' : f);
fs.rmSync(out, { recursive: true, force: true });
for (const f of [...files, ...fs.readdirSync(path.join(root, 'vendor')).filter(f => f.endsWith('.txt')).map(f => 'vendor/' + f)]) { fs.mkdirSync(path.dirname(path.join(out, f)), { recursive: true }); fs.copyFileSync(path.join(root, f), path.join(out, f)); }
console.log('www ready');
