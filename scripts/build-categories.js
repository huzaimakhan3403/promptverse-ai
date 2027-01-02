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

const CSS = ':root{color-scheme:dark}pre{scrollbar-width:thin;scrollbar-color:#475569 transparent}*,*:before,*:after{box-sizing:border-box}header nav.w,footer nav.w{padding-top:16px;padding-bottom:16px}main.w{padding-top:36px;padding-bottom:32px}body{margin:0;background:#020617;color:#e2e8f0;font:16px/1.75 "Plus Jakarta Sans",Inter,system-ui,sans-serif}a{color:#a5b4fc;text-decoration:none}a:hover{color:#c7d2fe}' +
  '.w{max-width:80rem;margin:auto;padding:0 20px}header{position:sticky;top:0;z-index:5;background:rgba(15,23,42,.92);backdrop-filter:blur(14px);border-bottom:1px solid #1e293b}footer{border-top:1px solid #1e293b;margin-top:64px;background:#020617}' +
  'nav{display:flex;flex-wrap:wrap;align-items:center;gap:10px 22px;padding:18px 0}.brand{font-size:1.15rem;font-weight:800;color:#fff;margin-right:auto}main{padding-top:52px;padding-bottom:32px}.eyebrow{color:#a5b4fc;text-transform:uppercase;letter-spacing:.14em;font-size:.75rem;font-weight:800}' +
  'h1{font-size:clamp(2rem,5vw,3.4rem);line-height:1.12;letter-spacing:-.035em;color:#fff;margin:14px 0 18px;max-width:900px}h2{color:#fff;margin:42px 0 16px;font-size:1.55rem;line-height:1.3}h3{color:#fff;margin:0 0 8px;font-size:1.08rem;line-height:1.4}p{color:#cbd5e1}.intro{max-width:850px;font-size:1.05rem;line-height:1.9}.count{color:#a5b4fc;font-weight:700}' +
  '.g{display:grid;gap:18px;grid-template-columns:repeat(auto-fill,minmax(min(100%,21rem),1fr));margin-top:22px}article{scroll-margin-top:110px;background:linear-gradient(145deg,#0f172a,#0b1223);border:1px solid #26344a;border-radius:18px;padding:22px;min-width:0;box-shadow:0 10px 28px rgba(0,0,0,.16)}article p{line-height:1.75}pre{white-space:pre-wrap;overflow-wrap:anywhere;background:#020617;border:1px solid #1e293b;border-radius:12px;padding:14px;font-size:.86rem;line-height:1.65;max-height:13rem;overflow:auto;color:#e2e8f0}pre.out{max-height:26rem}details{margin-top:14px;border-top:1px solid #26344a;padding-top:12px}summary{cursor:pointer;color:#a5b4fc;font-weight:700}h4{margin:14px 0 4px;color:#fff}details p{white-space:pre-wrap;overflow-wrap:anywhere}button{background:#4f46e5;color:#fff;border:1px solid #6366f1;border-radius:11px;padding:9px 18px;font:inherit;font-size:.9rem;font-weight:700;cursor:pointer}button:hover{background:#6366f1}.pill{display:inline-block;border:1px solid #3730a3;background:#312e811f;color:#c7d2fe;padding:5px 11px;border-radius:999px;font-size:.8rem;font-weight:700}.explore{gap:12px}.explore a{padding:8px 12px;border:1px solid #334155;border-radius:12px;background:#0f172a}.faq{max-width:850px;border-bottom:1px solid #1e293b;padding:12px 0}';

const TRACKING = '<meta name="google-adsense-account" content="ca-pub-4485609330386151"><script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-4485609330386151" crossorigin="anonymous"></script>' +
  '<script async src="https://www.googletagmanager.com/gtag/js?id=G-9KQMHVC90N"></script><script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag("js",new Date());gtag("config","G-9KQMHVC90N");</script>';

// Each category page links to the guides that fit its topic.
const GUIDES = {
  'image-generation': ['how-to-write-better-ai-image-generation-prompts'],
  coding: ['ultimate-tailwind-react-component-generator-prompt', 'how-to-craft-perfect-chatgpt-system-prompts'],
  writing: ['how-to-craft-perfect-chatgpt-system-prompts', 'how-to-fact-check-ai-answers-before-publishing'],
  marketing: ['how-to-use-ai-for-content-creation-and-marketing'],
  business: ['how-to-use-ai-with-private-documents-safely', 'ai-prompts-for-data-entry-and-marketplace-listings'],
  career: ['how-to-use-ai-with-private-documents-safely', 'how-to-test-and-improve-ai-prompts']
};
const guideLinks = slug => (GUIDES[slug] || []).map(g => {
  const title = read('content/blog/' + g + '.md').match(/^title:\s*["']?(.*?)["']?\s*$/m)[1];
  return '<a href="/blog/' + g + '.html">' + esc(title) + '</a>';
}).join('');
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
    {'@type':'CollectionPage', name:c.h1, description:c.description, url, mainEntity:{'@type':'ItemList', numberOfItems:list.length, itemListElement:list.map((p,i)=>({'@type':'ListItem',position:i+1,name:p.title,url:url+'#prompt-'+p.id}))}},
    {'@type':'FAQPage', mainEntity:c.faqs.map(f=>({'@type':'Question',name:f.q,acceptedAnswer:{'@type':'Answer',text:f.a}}))},
    {'@type':'BreadcrumbList', itemListElement:[
      {'@type':'ListItem', position:1, name:'Home', item:BASE + '/'},
      {'@type':'ListItem', position:2, name:c.category + ' prompts', item:url}]}]};
  const cards = list.map(p => '<article id="prompt-' + esc(p.id) + '"><h3>' + esc(p.title) + '</h3><p>' + esc(p.desc) + '</p><pre>' + esc(p.prompt) + '</pre><button type="button">Copy prompt</button>' + guide(p.guide) + sample(p.sample) + '</article>').join('\n');
  return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' + TRACKING +
    '<title>' + esc(c.title) + '</title><meta name="description" content="' + esc(c.description) + '"><link rel="canonical" href="' + url + '"><meta name="robots" content="index,follow">' +
    '<meta name="twitter:card" content="summary"><meta name="twitter:title" content="' + esc(c.title) + '"><meta name="twitter:description" content="' + esc(c.description) + '"><meta property="og:type" content="website"><meta property="og:site_name" content="PromptVerse AI"><meta property="og:title" content="' + esc(c.title) + '"><meta property="og:description" content="' + esc(c.description) + '"><meta property="og:url" content="' + url + '"><meta property="og:image" content="' + BASE + '/images/og-share.png">' +
    '<script type="application/ld+json">' + json(schema) + '</script><style>' + CSS + '</style></head><body>' +
    '<header><nav class="w"><a class="brand" href="/">Prompt<span style="color:#818cf8">Verse</span> AI</a><a href="/#prompts">All prompts</a><a href="/#ai-tools">Free tools</a><a href="/blog/">AI guides</a></nav></header>' +
    '<main class="w"><p class="eyebrow">PromptVerse prompt library</p><h1>' + esc(c.h1) + '</h1><p class="intro">' + esc(c.intro) + '</p>' +
    '<p class="pill">' + list.length + ' practical ' + esc(c.category.toLowerCase()) + ' prompts</p><h2>Explore the ' + esc(c.category.toLowerCase()) + ' prompt collection</h2><details><summary>Jump to a prompt</summary><nav>' + list.map(p => '<a href="#prompt-' + esc(p.id) + '">' + esc(p.title) + '</a>').join('') + '</nav></details><div class="g">' + cards + '</div>' +
    '<h2>Frequently asked questions</h2>' + c.faqs.map(f => '<section class="faq"><h3>' + esc(f.q) + '</h3><p>' + esc(f.a) + '</p></section>').join('') +
    '<h2>Keep exploring</h2><nav class="explore">' + categoryLinks(categories.map(x => x.slug).filter(s => s !== c.slug)) + '<a href="/prompts/video">AI video prompts</a><a href="/prompts/new-year-2027">New Year 2027 prompts</a><a href="/prompts/ramadan-2027">Ramadan 2027 prompts</a><a href="/#prompts">Explore all AI prompts</a><a href="/blog/">Read AI guides</a>' + guideLinks(c.slug) + '</nav></main>' +
    '<footer><nav class="w"><a href="/about.html">About Us</a><a href="/editorial-policy.html">Editorial Policy</a><a href="/privacy-policy.html">Privacy Policy</a><a href="/terms-and-disclaimer.html">Terms &amp; Disclaimer</a><a href="/contact.html">Contact</a></nav></footer>' +
    '<script>document.addEventListener("click",function(e){var b=e.target.closest("article button");if(!b)return;navigator.clipboard.writeText(b.previousElementSibling.textContent).then(function(){b.textContent="Copied";setTimeout(function(){b.textContent="Copy prompt"},1500)})})</script></body></html>';
}

// Collection page for AI video prompts. The full usage guides stay on the category pages (linked), so text is not repeated.
const VIDEO_IDS = [352, 351, 177, 353, 359, 360, 355, 356, 357, 354, 358];

function videoPage() {
  const url = BASE + '/prompts/video';
  const title = 'AI Video Prompts for Veo, Kling and Runway | PromptVerse';
  const description = 'Copy AI video prompts for text-to-video, image-to-video, product, food, travel and explainer clips, with a simple method for writing and checking your own.';
  const list = VIDEO_IDS.map(id => {
    const p = prompts.find(x => x.id === id);
    if (!p) throw new Error('Missing video prompt ' + id);
    return p;
  });
  const slugOf = p => categories.find(c => c.category === p.category).slug;
  const schema = {'@context':'https://schema.org','@graph':[
    {'@type':'CollectionPage', name:'AI video prompts', description, url},
    {'@type':'BreadcrumbList', itemListElement:[
      {'@type':'ListItem', position:1, name:'Home', item:BASE + '/'},
      {'@type':'ListItem', position:2, name:'AI video prompts', item:url}]}]};
  const cards = list.map(p => '<article id="prompt-' + p.id + '"><h3>' + esc(p.title) + '</h3><p>' + esc(p.desc) + '</p><pre>' + esc(p.prompt) + '</pre><button type="button">Copy prompt</button><p><a href="/prompts/' + slugOf(p) + '#prompt-' + p.id + '">How to use: ' + esc(p.title) + '</a></p></article>').join('\n');
  const faqs = [
    ['Which tool should I use?', 'These prompts are written as plain instructions, so you can adapt them to tools such as Google Veo (in Google Flow), Kling or Runway. Features, clip lengths and free limits differ and change often, so check the tool before you generate.'],
    ['Can ChatGPT make the video?', 'Use ChatGPT to improve the wording of a prompt, then generate the clip in a video tool.'],
    ['Do I need to label AI video?', 'Many platforms, including Facebook and YouTube, ask you to label realistic AI-generated content. Read the current rule of the platform before posting.']];
  return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' + TRACKING +
    '<title>' + esc(title) + '</title><meta name="description" content="' + esc(description) + '"><link rel="canonical" href="' + url + '"><meta name="robots" content="index,follow">' +
    '<meta name="twitter:card" content="summary"><meta name="twitter:title" content="' + esc(title) + '"><meta name="twitter:description" content="' + esc(description) + '"><meta property="og:type" content="website"><meta property="og:site_name" content="PromptVerse AI"><meta property="og:title" content="' + esc(title) + '"><meta property="og:description" content="' + esc(description) + '"><meta property="og:url" content="' + url + '"><meta property="og:image" content="' + BASE + '/images/og-share.png">' +
    '<script type="application/ld+json">' + json(schema) + '</script><style>' + CSS + '</style></head><body>' +
    '<header><nav class="w"><a class="brand" href="/">Prompt<span style="color:#818cf8">Verse</span> AI</a><a href="/#prompts">All prompts</a><a href="/#ai-tools">Tools</a><a href="/blog/">AI guides</a></nav></header>' +
    '<main class="w"><h1>AI video prompts</h1><p>A video model has to decide everything you leave out. These prompts help you describe a short clip clearly, whether you start from text or from your own picture.</p>' +
    '<h2>How to write a video prompt</h2><ol><li><strong>Subject:</strong> who or what is in the shot.</li><li><strong>Action:</strong> one clear movement that fits in a few seconds.</li><li><strong>Camera:</strong> close-up or wide, still, slow push-in or orbit.</li><li><strong>Look:</strong> style, lighting and time of day.</li><li><strong>Sound:</strong> ambient noise, effects or music, if the tool supports audio.</li><li><strong>Format:</strong> 9:16 for Reels and Shorts, 16:9 for landscape video.</li></ol>' +
    '<h2>Check the result before posting</h2><ul><li>Look closely at hands, faces and objects that move.</li><li>Read any text or numbers that appear in the video.</li><li>Use photos of real people only with their permission.</li><li>Do not present a generated scene as a real event.</li></ul>' +
    '<h2>' + list.length + ' video prompts</h2><div class="g">' + cards + '</div>' +
    '<h2>Frequently asked questions</h2>' + faqs.map(f => '<h3>' + esc(f[0]) + '</h3><p>' + esc(f[1]) + '</p>').join('') +
    '<h2>Keep exploring</h2><nav>' + categoryLinks(categories.map(x => x.slug)) + '<a href="/#prompts">Explore all AI prompts</a><a href="/blog/">Read AI guides</a></nav></main>' +
    '<footer><nav class="w"><a href="/about.html">About Us</a><a href="/editorial-policy.html">Editorial Policy</a><a href="/privacy-policy.html">Privacy Policy</a><a href="/terms-and-disclaimer.html">Terms &amp; Disclaimer</a><a href="/contact.html">Contact</a></nav></footer>' +
    '<script>document.addEventListener("click",function(e){var b=e.target.closest("article button");if(!b)return;navigator.clipboard.writeText(b.previousElementSibling.textContent).then(function(){b.textContent="Copied";setTimeout(function(){b.textContent="Copy prompt"},1500)})})</script></body></html>';
}

// Seasonal page: New Year 2027 photo and greeting prompts.
function newYearPage() {
  const url = BASE + '/prompts/new-year-2027';
  const title = 'New Year 2027 AI Photo Prompts for ChatGPT & Gemini';
  const description = 'Copy New Year 2027 AI prompts for portraits, family photos, WhatsApp status, party posters, videos and wishes. Tips to keep faces and the year correct.';
  const list = JSON.parse(read('content/new-year-2027.json'));
  const schema = {'@context':'https://schema.org','@graph':[
    {'@type':'CollectionPage', name:'New Year 2027 AI prompts', description, url},
    {'@type':'BreadcrumbList', itemListElement:[
      {'@type':'ListItem', position:1, name:'Home', item:BASE + '/'},
      {'@type':'ListItem', position:2, name:'New Year 2027 prompts', item:url}]}]};
  const cards = list.map((p,i) => '<article id="ny-' + (i+1) + '"><h3>' + esc(p.title) + '</h3><p>' + esc(p.desc) + '</p><pre>' + esc(p.prompt) + '</pre><button type="button">Copy prompt</button></article>').join('\n');
  return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' + TRACKING +
    '<title>' + esc(title) + '</title><meta name="description" content="' + esc(description) + '"><link rel="canonical" href="' + url + '"><meta name="robots" content="index,follow">' +
    '<meta name="twitter:card" content="summary_large_image"><meta property="og:type" content="website"><meta property="og:site_name" content="PromptVerse AI"><meta property="og:title" content="' + esc(title) + '"><meta property="og:description" content="' + esc(description) + '"><meta property="og:url" content="' + url + '"><meta property="og:image" content="' + BASE + '/images/og-share.png">' +
    '<script type="application/ld+json">' + json(schema) + '</script><style>' + CSS + '</style></head><body>' +
    '<header><nav class="w"><a class="brand" href="/">Prompt<span style="color:#818cf8">Verse</span> AI</a><a href="/#prompts">All prompts</a><a href="/#ai-tools">Tools</a><a href="/blog/">AI guides</a></nav></header>' +
    '<main class="w"><h1>New Year 2027 AI photo prompts</h1><p class="intro">Use these prompts in an AI image tool such as ChatGPT or Gemini to make New Year portraits, greetings and posters. Replace the words in [brackets] with your own details.</p>' +
    '<h2>Before you post</h2><ul><li>Upload a clear, front-facing photo and compare the faces in the result with the original.</li><li>Check that the year reads 2027 and every word is spelled correctly. If not, ask the tool to fix only the text.</li><li>Use photos of other people only with their permission.</li></ul>' +
    '<h2>' + list.length + ' prompts</h2><div class="g">' + cards + '</div>' +
    '<h2>Keep exploring</h2><nav>' + categoryLinks(categories.map(x => x.slug)) + '<a href="/prompts/video">AI video prompts</a><a href="/prompts/ramadan-2027">Ramadan 2027 prompts</a><a href="/blog/how-to-write-better-ai-image-generation-prompts.html">Image prompt guide</a></nav></main>' +
    '<footer><nav class="w"><a href="/about.html">About Us</a><a href="/editorial-policy.html">Editorial Policy</a><a href="/privacy-policy.html">Privacy Policy</a><a href="/terms-and-disclaimer.html">Terms &amp; Disclaimer</a><a href="/contact.html">Contact</a></nav></footer>' +
    '<script>document.addEventListener("click",function(e){var b=e.target.closest("article button");if(!b)return;navigator.clipboard.writeText(b.previousElementSibling.textContent).then(function(){b.textContent="Copied";setTimeout(function(){b.textContent="Copy prompt"},1500)})})</script></body></html>';
}

// Seasonal page: Ramadan 2027 prompts.
function ramadanPage() {
  const url = BASE + '/prompts/ramadan-2027';
  const title = 'Ramadan 2027 AI Prompts: Posters, Status and Iftar Deals';
  const description = 'Copy Ramadan 2027 AI prompts for Ramadan Mubarak posters, WhatsApp status, family iftar photos, Sehri and Iftar deals and Marketplace sellers.';
  const list = JSON.parse(read('content/ramadan-2027.json'));
  const schema = {'@context':'https://schema.org','@graph':[
    {'@type':'CollectionPage', name:'Ramadan 2027 AI prompts', description, url},
    {'@type':'BreadcrumbList', itemListElement:[
      {'@type':'ListItem', position:1, name:'Home', item:BASE + '/'},
      {'@type':'ListItem', position:2, name:'Ramadan 2027 prompts', item:url}]}]};
  const cards = list.map((p,i) => '<article id="ramadan-' + (i+1) + '"><h3>' + esc(p.title) + '</h3><p>' + esc(p.desc) + '</p><pre>' + esc(p.prompt) + '</pre><button type="button">Copy prompt</button></article>').join('\n');
  return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' + TRACKING +
    '<title>' + esc(title) + '</title><meta name="description" content="' + esc(description) + '"><link rel="canonical" href="' + url + '"><meta name="robots" content="index,follow">' +
    '<meta name="twitter:card" content="summary_large_image"><meta property="og:type" content="website"><meta property="og:site_name" content="PromptVerse AI"><meta property="og:title" content="' + esc(title) + '"><meta property="og:description" content="' + esc(description) + '"><meta property="og:url" content="' + url + '"><meta property="og:image" content="' + BASE + '/images/og-share.png">' +
    '<script type="application/ld+json">' + json(schema) + '</script><style>' + CSS + '</style></head><body>' +
    '<header><nav class="w"><a class="brand" href="/">Prompt<span style="color:#818cf8">Verse</span> AI</a><a href="/#prompts">All prompts</a><a href="/#ai-tools">Tools</a><a href="/blog/">AI guides</a></nav></header>' +
    '<main class="w"><h1>Ramadan 2027 AI prompts</h1><p class="intro">Use these prompts for Ramadan greetings, status images, family photos, iftar offers and daily planning. Replace the words in [brackets] with your own details.</p>' +
    '<p>Ramadan 2027 is expected to begin around 8 February in Pakistan. The exact date depends on the moon sighting, so follow the official announcement.</p>' +
    '<h2>Before you post</h2><ul><li>AI image tools often write Arabic incorrectly. Add any verse or Arabic text yourself from a trusted source.</li><li>Check names, prices, dates and phone numbers letter by letter.</li><li>Use photos of other people only with their permission.</li></ul>' +
    '<h2>' + list.length + ' prompts</h2><div class="g">' + cards + '</div>' +
    '<h2>Keep exploring</h2><nav>' + categoryLinks(categories.map(x => x.slug)) + '<a href="/prompts/video">AI video prompts</a><a href="/prompts/new-year-2027">New Year 2027 prompts</a><a href="/blog/how-to-write-better-ai-image-generation-prompts.html">Image prompt guide</a></nav></main>' +
    '<footer><nav class="w"><a href="/about.html">About Us</a><a href="/editorial-policy.html">Editorial Policy</a><a href="/privacy-policy.html">Privacy Policy</a><a href="/terms-and-disclaimer.html">Terms &amp; Disclaimer</a><a href="/contact.html">Contact</a></nav></footer>' +
    '<script>document.addEventListener("click",function(e){var b=e.target.closest("article button");if(!b)return;navigator.clipboard.writeText(b.previousElementSibling.textContent).then(function(){b.textContent="Copied";setTimeout(function(){b.textContent="Copy prompt"},1500)})})</script></body></html>';
}

for (const c of categories) {
  const dir = path.join(OUT, 'prompts', c.slug);
  fs.mkdirSync(dir, {recursive:true});
  fs.writeFileSync(path.join(dir, 'index.html'), page(c));
}

fs.mkdirSync(path.join(OUT, 'prompts', 'video'), {recursive:true});
fs.writeFileSync(path.join(OUT, 'prompts', 'video', 'index.html'), videoPage());

fs.mkdirSync(path.join(OUT, 'prompts', 'ramadan-2027'), {recursive:true});
fs.writeFileSync(path.join(OUT, 'prompts', 'ramadan-2027', 'index.html'), ramadanPage());

fs.mkdirSync(path.join(OUT, 'prompts', 'new-year-2027'), {recursive:true});
fs.writeFileSync(path.join(OUT, 'prompts', 'new-year-2027', 'index.html'), newYearPage());

// Link the new pages from the homepage so visitors and crawlers can reach them.
const indexPath = path.join(OUT, 'index.html');
const marker = '<div id="prompts-grid"';
const home = fs.readFileSync(indexPath, 'utf8');
if (!home.includes(marker)) throw new Error('Homepage prompt grid not found');
const links = '<nav aria-label="Prompt categories" class="flex flex-wrap justify-center gap-4 mb-8 text-sm font-semibold text-indigo-600 dark:text-indigo-400">' + categoryLinks(categories.map(c => c.slug)) + '<a href="/prompts/video">AI video prompts</a><a href="/prompts/new-year-2027">New Year 2027 prompts</a><a href="/prompts/ramadan-2027">Ramadan 2027 prompts</a></nav>\n';
fs.writeFileSync(indexPath, home.replace(marker, () => links + marker));

const sitemapPath = path.join(OUT, 'sitemap.xml');
const entries = categories.map(c => '  <url><loc>' + BASE + '/prompts/' + c.slug + '</loc><lastmod>2027-01-02</lastmod></url>\n').join('') + '  <url><loc>' + BASE + '/prompts/video</loc></url>\n' +
  '  <url><loc>' + BASE + '/prompts/ramadan-2027</loc><lastmod>2026-12-31</lastmod></url>\n' +
  '  <url><loc>' + BASE + '/prompts/new-year-2027</loc><lastmod>2026-12-31</lastmod></url>\n';
fs.writeFileSync(sitemapPath, fs.readFileSync(sitemapPath, 'utf8').replace('</urlset>', () => entries + '</urlset>'));

// Favicon on every generated page (search results show it next to the site name).
for (const name of fs.readdirSync(OUT, {recursive:true})) {
  const file = path.join(OUT, name);
  if (!name.endsWith('.html') || !fs.statSync(file).isFile()) continue;
  const html = fs.readFileSync(file, 'utf8');
  if (!/rel="(shortcut )?icon"/.test(html)) fs.writeFileSync(file, html.replace('</head>', () => '<link rel="icon" href="/images/favicon.svg" type="image/svg+xml"></head>'));
}

console.log('Category pages built:', categories.map(c => c.slug + ' (' + prompts.filter(p => p.category === c.category).length + ')').join(', '));

// "Back to top" button on the long prompt pages
const TOP_BUTTON = '<a href="#" aria-label="Back to top" style="position:fixed;right:16px;bottom:16px;z-index:20;background:#4f46e5;color:#fff;border:1px solid #6366f1;border-radius:999px;padding:10px 16px;font-weight:700;font-size:.85rem">&uarr; Top</a>';
for (const slug of fs.readdirSync(path.join(OUT, 'prompts'))) {
  const file = path.join(OUT, 'prompts', slug, 'index.html');
  if (!fs.existsSync(file)) continue;
  fs.writeFileSync(file, fs.readFileSync(file, 'utf8').replace('</body>', () => TOP_BUTTON + '</body>'));
}
