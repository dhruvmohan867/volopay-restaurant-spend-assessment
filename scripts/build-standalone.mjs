import { readFile, writeFile } from 'node:fs/promises';

const dist = new URL('../dist/', import.meta.url);
const output = new URL('../preview.html', import.meta.url);
let html = await readFile(new URL('index.html', dist), 'utf8');
const script = /<script type="module"[^>]*\bsrc="(\.\/assets\/[^"]+\.js)"[^>]*><\/script>/;
const stylesheet = /<link rel="stylesheet"[^>]*\bhref="(\.\/assets\/[^"]+\.css)"[^>]*>/;
const scriptPath = html.match(script)?.[1];
const stylesheetPath = html.match(stylesheet)?.[1];

if (!scriptPath || !stylesheetPath) {
  throw new Error('Expected one Vite script and one stylesheet. Run npm run build first.');
}

const [javascript, css] = await Promise.all([
  readFile(new URL(scriptPath, dist), 'utf8'),
  readFile(new URL(stylesheetPath, dist), 'utf8'),
]);
html = html.replace(script, () => '<script type="module">\n' + javascript.replace(/<\/script/gi, '<\\/script') + '\n</script>');
html = html.replace(stylesheet, () => '<style>\n' + css.replace(/<\/style/gi, '<\\/style') + '\n</style>');

if (/<(?:script|link)\b[^>]*(?:src|href)=/i.test(html)) {
  throw new Error('Standalone preview still depends on another file.');
}

await writeFile(output, html);
console.log('Created preview.html');
