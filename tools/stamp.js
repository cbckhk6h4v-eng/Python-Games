// Gives sw.js a new version based on the contents of every file it stores.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const root = path.join(__dirname, '..'), sw = path.join(root, 'sw.js'), src = fs.readFileSync(sw, 'utf8');
const files = eval(src.match(/const FILES = (\[[^\]]*\])/)[1]), h = crypto.createHash('sha256');
files.forEach(f => h.update(fs.readFileSync(path.join(root, f === './' ? 'index.html' : f))));
const v = h.digest('hex').slice(0, 10);
fs.writeFileSync(sw, src.replace(/const VERSION = '[^']*'/, `const VERSION = '${v}'`));
console.log('version', v);
