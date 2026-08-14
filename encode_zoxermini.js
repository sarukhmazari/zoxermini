const path = require('path');
const fs   = require('fs');
const JavaScriptObfuscator = require('javascript-obfuscator');

const SRC  = __dirname;
const DEST = path.join(__dirname, '..', 'Encoded ZoxerMini');

// Files / dirs that must NOT be obfuscated (copied verbatim)
const SKIP_OBFUSCATE = new Set([
  'package.json',
  'package-lock.json',
  '.env',
  '.env.example',
  '.gitignore',
  '.gitattributes',
  'ZoxerMini.png',
  'encode_zoxermini.js'
]);

// Directories that should be copied verbatim
const SKIP_DIRS = new Set([
  'node_modules',
  '.git',
  'session',
  'sessions',
  'data',
  'temp',
  'tmp'
]);

const OBF_OPTIONS = {
  compact: true,
  controlFlowFlattening: true,
  controlFlowFlatteningThreshold: 0.5,
  deadCodeInjection: true,
  deadCodeInjectionThreshold: 0.2,
  debugProtection: false,
  disableConsoleOutput: false,
  identifierNamesGenerator: 'hexadecimal',
  log: false,
  numbersToExpressions: true,
  renameGlobals: false,
  selfDefending: false,
  simplify: true,
  splitStrings: true,
  splitStringsChunkLength: 8,
  stringArray: true,
  stringArrayCallsTransform: true,
  stringArrayEncoding: ['base64'],
  stringArrayIndexShift: true,
  stringArrayRotate: true,
  stringArrayShuffle: true,
  stringArrayWrappersCount: 2,
  stringArrayWrappersChainedCalls: true,
  stringArrayWrappersParametersMaxCount: 4,
  stringArrayWrappersType: 'function',
  stringArrayThreshold: 0.75,
  transformObjectKeys: false,
  unicodeEscapeSequence: false,
  target: 'node',
};

let copied = 0, obfuscated = 0, skipped = 0, errors = 0;

function ensureDir(dirPath) {
  if (!fs.existsSync(dirPath)) fs.mkdirSync(dirPath, { recursive: true });
}

function copyVerbatim(src, dest) {
  ensureDir(path.dirname(dest));
  fs.copyFileSync(src, dest);
  copied++;
}

function obfuscateFile(src, dest) {
  ensureDir(path.dirname(dest));
  try {
    const code = fs.readFileSync(src, 'utf8');
    const result = JavaScriptObfuscator.obfuscate(code, OBF_OPTIONS);
    fs.writeFileSync(dest, result.getObfuscatedCode(), 'utf8');
    obfuscated++;
    console.log(`  [ENCODED] ${path.relative(SRC, src)}`);
  } catch (err) {
    console.warn(`  [WARN] Could not encode ${path.relative(SRC, src)}: ${err.message} — copying verbatim`);
    fs.copyFileSync(src, dest);
    errors++;
  }
}

function copyDirVerbatim(src, dest) {
  ensureDir(dest);
  if (!fs.existsSync(src)) return;
  const entries = fs.readdirSync(src, { withFileTypes: true });
  for (const e of entries) {
    const s = path.join(src, e.name);
    const d = path.join(dest, e.name);
    if (e.isDirectory()) {
      copyDirVerbatim(s, d);
    } else {
      ensureDir(path.dirname(d));
      fs.copyFileSync(s, d);
      copied++;
    }
  }
}

function walk(srcDir, destDir) {
  ensureDir(destDir);
  const entries = fs.readdirSync(srcDir, { withFileTypes: true });

  for (const entry of entries) {
    const srcPath  = path.join(srcDir, entry.name);
    const destPath = path.join(destDir, entry.name);

    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name)) {
        copyDirVerbatim(srcPath, destPath);
      } else {
        walk(srcPath, destPath);
      }
    } else {
      const ext      = path.extname(entry.name).toLowerCase();
      const isJs     = ext === '.js';
      const skipFile = SKIP_OBFUSCATE.has(entry.name);

      if (isJs && !skipFile) {
        obfuscateFile(srcPath, destPath);
      } else {
        copyVerbatim(srcPath, destPath);
        skipped++;
      }
    }
  }
}

console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
console.log('  Encoding ZoxerMini Bot (Preserving Images & Data)   ');
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
console.log(`  Source : ${SRC}`);
console.log(`  Dest   : ${DEST}`);
console.log('');

if (fs.existsSync(DEST)) {
  console.log('  Cleaning existing output directory...');
  fs.rmSync(DEST, { recursive: true, force: true });
}

walk(SRC, DEST);

console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
console.log(`  ✅ Done!`);
console.log(`     Encoded JS files : ${obfuscated}`);
console.log(`     Copied as-is     : ${copied + skipped} (including ZoxerMini.png)`);
console.log(`     Errors           : ${errors}`);
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
