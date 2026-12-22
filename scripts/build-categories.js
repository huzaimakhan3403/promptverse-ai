// Generates /prompts/<category> pages. Runs after build-blog.js (which creates dist/).
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = process.cwd();
const OUT = path.join(ROOT, 'dist');
const BASE = 'https://promptverse-official.vercel.app';
const read = file => fs.readFileSync(path.join(ROOT, file), 'utf8');
const esc = v => String(v).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const json = v => JSON.stringify(v).replace(/</g, '\\u003c');

const categories = JSON.parse(read('content/categories.json'));
const builtIn = read('index.html').match(/const featured2026Prompts = (\[[\s\S]*?\n\s*\]);/);
if (!builtIn) throw new Error('featured2026Prompts not found in index.html');
const prompts = JSON.parse(read('prompts.json')).concat(vm.runInNewContext(builtIn[1]));
const bySlug = Object.fromEntries(categories.map(c => [c.slug, c]));

const CSS = 'body{margin:0;background:#020617;color:#e2e8f0;font:16px/1.7 system-ui,sans-serif}a{color:#a5b4fc}' +
  '.w{max-width:72rem;margin:auto;padding:0 20px}header,footer{border-color:#1e293b;border-style:solid;border-width:0}header{border-bottom-width:1px}footer{border-top-width:1px;margin-top:48px}' +
  'nav{display:flex;flex-wrap:wrap;gap:8px 20px;padding:18px 0}h1{font-size:clamp(1.8rem,5vw,2.8rem);line-height:1.2;color:#fff}h2{color:#fff;margin-top:40px}h3{color:#fff;margin:0 0 8px;font-size:1.05rem}' +
  '.g{display:grid;gap:20px;grid-template-columns:repeat(auto-fill,minmax(min(100%,20rem),1fr))}article{background:#0f172a;border:1px solid #1e293b;border-radius:16px;padding:20px;min-width:0}' +
  'pre{white-space:pre-wrap;overflow-wrap:anywhere;background:#020617;border-radius:10px;padding:12px;font-size:.85rem;max-height:12rem;overflow:auto}pre.out{max-height:24rem}details{margin-top:14px}summary{cursor:pointer;color:#6ee7b7;font-weight:600}h4{margin:14px 0 4px;color:#fff}details p{white-space:pre-wrap;overflow-wrap:anywhere}button{background:#4f46e5;color:#fff;border:0;border-radius:10px;padding:8px 18px;cursor:pointer}';

const TRACKING = '<meta name="google-adsense-account" content="ca-pub-4485609330386151"><script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-4485609330386151" crossorigin="anonymous"></script>' +
  '<script async src="https://www.googletagmanager.com/gtag/js?id=G-9KQMHVC90N"></script><script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag("js",new Date());gtag("config","G-9KQMHVC90N");</script>';

const categoryLinks = slugs => slugs.map(s => '<a href="/prompts/' + s + '">' + esc(bySlug[s].category) + ' prompts</a>').join('');

// A real AI reply for the prompt, with our review. Only some prompts have one.
const sample = s => !s ? '' : '<details><summary>See a real sample output</summary><p>Generated with ' + esc(s.ai) + ', ' + esc(s.date) + '. Your results will differ.</p>' +
  '<h4>Prompt we used</h4><pre>' + esc(s.input) + '</pre><h4>Output</h4><pre class="out">' + esc(s.output) + '</pre><h4>Our review</h4><p>' + esc(s.note) + '</p></details>';

// Usage notes written for each prompt.
const guide = g => !g ? '' : '<details><summary>How to use this prompt</summary>' +
  [['When to use', g.when_to_use], ['How to customize', g.how_to_customize], ['Example input', g.example_input], ['Expected output', g.expected_output], ['Pro tips', g.pro_tips]]
    .filter(x => x[1]).map(x => '<h4>' + x[0] + '</h4><p>' + esc(x[1]) + '</p>').join('') + '</details>';

function page(c) {
  const url = BASE + '/prompts/' + c.slug;
  const list = prompts.filter(p => p.category === c.category);
  if (!list.length) throw new Error('No prompts for category ' + c.category);
  const schema = {'@context':'https://schema.org','@graph':[
    {'@type':'CollectionPage', name:c.h1, description:c.description, url},
    {'@type':'BreadcrumbList', itemListElement:[
      {'@type':'ListItem', position:1, name:'Home', item:BASE + '/'},
      {'@type':'ListItem', position:2, name:c.category + ' prompts', item:url}]}]};
  const cards = list.map(p => '<article id="prompt-' + esc(p.id) + '"><h3>' + esc(p.title) + '</h3><p>' + esc(p.desc) + '</p><pre>' + esc(p.prompt) + '</pre><button type="button">Copy prompt</button>' + guide(p.guide) + sample(p.sample) + '</article>').join('\n');
  return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' + TRACKING +
    '<title>' + esc(c.title) + '</title><meta name="description" content="' + esc(c.description) + '"><link rel="canonical" href="' + url + '"><meta name="robots" content="index,follow">' +
    '<meta name="twitter:card" content="summary"><meta name="twitter:title" content="' + esc(c.title) + '"><meta name="twitter:description" content="' + esc(c.description) + '"><meta property="og:type" content="website"><meta property="og:site_name" content="PromptVerse AI"><meta property="og:title" content="' + esc(c.title) + '"><meta property="og:description" content="' + esc(c.description) + '"><meta property="og:url" content="' + url + '"><meta property="og:image" content="' + BASE + '/images/blog-system-prompts.svg">' +
    '<script type="application/ld+json">' + json(schema) + '</script><style>' + CSS + '</style></head><body>' +
    '<header><nav class="w"><a href="/"><strong>PromptVerse AI</strong></a><a href="/#prompts">All prompts</a><a href="/#ai-tools">Tools</a><a href="/blog/">AI guides</a></nav></header>' +
    '<main class="w"><h1>' + esc(c.h1) + '</h1><p>' + esc(c.intro) + '</p>' +
    '<h2>' + list.length + ' ' + esc(c.category.toLowerCase()) + ' prompts</h2><details><summary>Jump to a prompt</summary><nav>' + list.map(p => '<a href="#prompt-' + esc(p.id) + '">' + esc(p.title) + '</a>').join('') + '</nav></details><div class="g">' + cards + '</div>' +
    '<h2>Frequently asked questions</h2>' + c.faqs.map(f => '<h3>' + esc(f.q) + '</h3><p>' + esc(f.a) + '</p>').join('') +
    '<h2>Keep exploring</h2><nav>' + categoryLinks(categories.map(x => x.slug).filter(s => s !== c.slug)) + '<a href="/#prompts">Explore all AI prompts</a><a href="/blog/">Read AI guides</a></nav></main>' +
    '<footer><nav class="w"><a href="/about.html">About Us</a><a href="/editorial-policy.html">Editorial Policy</a><a href="/privacy-policy.html">Privacy Policy</a><a href="/terms-and-disclaimer.html">Terms &amp; Disclaimer</a><a href="/contact.html">Contact</a></nav></footer>' +
    '<script>document.addEventListener("click",function(e){var b=e.target.closest("article button");if(!b)return;navigator.clipboard.writeText(b.previousElementSibling.textContent).then(function(){b.textContent="Copied";setTimeout(function(){b.textContent="Copy prompt"},1500)})})</script></body></html>';
}

for (const c of categories) {
  const dir = path.join(OUT, 'prompts', c.slug);
  fs.mkdirSync(dir, {recursive:true});
  fs.writeFileSync(path.join(dir, 'index.html'), page(c));
}

// Link the new pages from the homepage so visitors and crawlers can reach them.
const indexPath = path.join(OUT, 'index.html');
const marker = '<div id="prompts-grid"';
const home = fs.readFileSync(indexPath, 'utf8');
if (!home.includes(marker)) throw new Error('Homepage prompt grid not found');
const links = '<nav aria-label="Prompt categories" class="flex flex-wrap justify-center gap-4 mb-8 text-sm font-semibold text-indigo-600 dark:text-indigo-400">' + categoryLinks(categories.map(c => c.slug)) + '</nav>\n';
fs.writeFileSync(indexPath, home.replace(marker, () => links + marker));

const sitemapPath = path.join(OUT, 'sitemap.xml');
const entries = categories.map(c => '  <url><loc>' + BASE + '/prompts/' + c.slug + '</loc></url>\n').join('');
fs.writeFileSync(sitemapPath, fs.readFileSync(sitemapPath, 'utf8').replace('</urlset>', () => entries + '</urlset>'));

console.log('Category pages built:', categories.map(c => c.slug + ' (' + prompts.filter(p => p.category === c.category).length + ')').join(', '));
