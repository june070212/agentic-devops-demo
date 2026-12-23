'use strict';
// Zero-dependency lint for every JavaScript file in src/, test/ and scripts/.
const fs = require('node:fs');
const path = require('node:path');
const { Script } = require('node:vm');
const { wrap } = require('node:module');

const ROOT = path.resolve(__dirname, '..');
const DIRECTORIES = ['src', 'test', 'scripts'];
const MAX_LINE_LENGTH = 120;

const LINE_RULES = [
  { pattern: /\t/, message: 'tab character (use spaces)' },
  { pattern: /[ \t]+$/, message: 'trailing whitespace' },
  { pattern: /^\s*debugger\s*;?\s*$/, message: 'debugger statement' },
  { pattern: /\b(?:describe|it|test)\.only\s*\(/, message: 'focused test (.only) skips the rest of the suite' },
];

// Dynamic code evaluation and stray debug output are not allowed in library code.
const SOURCE_LINE_RULES = [
  { pattern: /\beval\s*\(/, message: 'eval() is not allowed' },
  { pattern: /\bnew\s+Function\s*\(/, message: 'new Function() is not allowed' },
  { pattern: /\bconsole\.log\s*\(/, message: 'console.log in library code' },
];

function listJsFiles(directory) {
  const absolute = path.join(ROOT, directory);
  if (!fs.existsSync(absolute)) return [];
  return fs.readdirSync(absolute, { withFileTypes: true }).flatMap((entry) => {
    const relative = path.join(directory, entry.name);
    if (entry.isDirectory()) return listJsFiles(relative);
    return entry.isFile() && entry.name.endsWith('.js') ? [relative] : [];
  });
}

function lintFile(file) {
  const problems = [];
  const report = (line, message) => problems.push(`${file}:${line}: ${message}`);
  const content = fs.readFileSync(path.join(ROOT, file), 'utf8');

  try {
    // Compile as a CommonJS module without executing it.
    new Script(wrap(content), { filename: file });
  } catch (error) {
    report(1, `syntax error: ${error.message}`);
  }
  if (content.includes('\r')) report(1, 'carriage return (use LF line endings)');
  if (content.length > 0 && !content.endsWith('\n')) report(1, 'missing final newline');

  const rules = file.startsWith(`src${path.sep}`) ? [...LINE_RULES, ...SOURCE_LINE_RULES] : LINE_RULES;
  content.split('\n').forEach((text, index) => {
    const line = index + 1;
    if (text.length > MAX_LINE_LENGTH) report(line, `line longer than ${MAX_LINE_LENGTH} characters`);
    for (const { pattern, message } of rules) {
      if (pattern.test(text)) report(line, message);
    }
  });
  return problems;
}

const files = DIRECTORIES.flatMap(listJsFiles).sort();
const problems = files.flatMap(lintFile);
if (problems.length > 0) {
  console.error(problems.join('\n'));
  console.error(`Lint failed: ${problems.length} problem(s) in ${files.length} file(s).`);
  process.exit(1);
}
console.log(`Lint passed: ${files.length} file(s) checked.`);
