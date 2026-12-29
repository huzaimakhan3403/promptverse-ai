// Replaces the Tailwind CDN script with CSS compiled at build time (faster first paint).
// Runs last, so it sees every page in dist/.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const postcss = require('postcss');
const tailwindcss = require('tailwindcss');

const OUT = path.join(process.cwd(), 'dist');
const CDN = /<script src="https:\/\/cdn\.tailwindcss\.com"><\/script>/;
const CONFIG = /<script>\s*tailwind\.config\s*=\s*(\{[\s\S]*?\});?\s*<\/script>/;
// Font stylesheets load without blocking the first paint.
const BLOCKING = /<link\b(?=[^>]*rel="stylesheet")(?=[^>]*href="(https:\/\/(?:fonts\.googleapis\.com|cdnjs\.cloudflare\.com)[^"]+)")[^>]*>|<link\b[^>]*href="(https:\/\/fonts\.googleapis\.com[^"]+)"[^>]*rel="stylesheet"[^>]*>/g;

async function main() {
  let count = 0;
  for (const name of fs.readdirSync(OUT, {recursive: true})) {
    const file = path.join(OUT, name);
    if (!name.endsWith('.html') || !fs.statSync(file).isFile()) continue;
    let html = fs.readFileSync(file, 'utf8');
    html = html.replace(BLOCKING, (tag, a, b) => {
      const href = a || b;
      return '<link rel="stylesheet" href="' + href + '" media="print" onload="this.media=\'all\'"><noscript><link rel="stylesheet" href="' + href + '"></noscript>';
    });
    if (CDN.test(html)) {
      const found = html.match(CONFIG);
      const config = found ? vm.runInNewContext('(' + found[1] + ')') : {};
      const result = await postcss([tailwindcss({...config, content: [{raw: html, extension: 'html'}]})])
        .process('@tailwind base;@tailwind components;@tailwind utilities;', {from: undefined});
      const css = result.css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\n\s*/g, '');
      // Same position the CDN used: the end of <head>.
      html = html.replace(CDN, '').replace(CONFIG, '').replace('</head>', () => '<style>' + css + '</style></head>');
      count++;
    }
    fs.writeFileSync(file, html);
  }
  console.log('Compiled Tailwind CSS for pages:', count);
}
main().catch(error => { console.error(error); process.exit(1); });
