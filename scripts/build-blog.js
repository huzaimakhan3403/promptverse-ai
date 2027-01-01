const fs = require('fs');
const path = require('path');
const matter = require('gray-matter');
const MarkdownIt = require('markdown-it');

const ROOT = process.cwd();
const OUT = path.join(ROOT, 'dist');
const BASE = 'https://promptverse-official.vercel.app';
const md = new MarkdownIt({ html: false, linkify: true, typographer: true });
const FALLBACK_IMAGE = 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 1200 675%22%3E%3Cdefs%3E%3ClinearGradient id=%22g%22 x2=%221%22 y2=%221%22%3E%3Cstop stop-color=%22%230f172a%22/%3E%3Cstop offset=%221%22 stop-color=%22%234f46e5%22/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width=%221200%22 height=%22675%22 fill=%22url(%23g)%22/%3E%3Ctext x=%22600%22 y=%22310%22 fill=%22white%22 font-family=%22Arial,sans-serif%22 font-size=%2264%22 font-weight=%22700%22 text-anchor=%22middle%22%3EPromptVerse AI%3C/text%3E%3Ctext x=%22600%22 y=%22380%22 fill=%22%23c7d2fe%22 font-family=%22Arial,sans-serif%22 font-size=%2228%22 text-anchor=%22middle%22%3EPractical AI Guides%3C/text%3E%3C/svg%3E';

function esc(value = '') {
  return String(value).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
}
function dateOnly(value) {
  if (!value) return '';
  const parsed = value instanceof Date ? value : new Date(value);
  return Number.isNaN(parsed.getTime()) ? '' : parsed.toISOString().slice(0, 10);
}
function slugify(value) {
  return String(value || '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}
function readPosts() {
  const dir = path.join(ROOT, 'content', 'blog');
  if (!fs.existsSync(dir)) return [];
  const posts = fs.readdirSync(dir).filter(file => file.endsWith('.md')).map(file => {
    const parsed = matter(fs.readFileSync(path.join(dir, file), 'utf8'));
    const data = parsed.data || {};
    const slug = slugify(data.slug || path.basename(file, '.md'));
    return { ...data, slug, body: parsed.content, draft: Boolean(data.draft) };
  }).filter(post => post.title && post.slug && !post.draft)
    .sort((a,b) => String(b.date || '').localeCompare(String(a.date || '')));

  const seen = new Set();
  const publishedSlugs = new Set(posts.map(post => post.slug));
  for (const post of posts) {
    if (seen.has(post.slug)) throw new Error('Duplicate published blog slug: ' + post.slug);
    seen.add(post.slug);
    for (const field of ['date', 'description', 'seo_description', 'featured_image', 'image_alt']) {
      if (!post[field] || !String(post[field]).trim()) {
        throw new Error('Published blog article "' + post.slug + '" is missing required metadata: ' + field);
      }
    }
    const publishedDate = dateOnly(post.date);
    const modifiedDate = dateOnly(post.date_modified || post.date);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(publishedDate) || !/^\d{4}-\d{2}-\d{2}$/.test(modifiedDate) || modifiedDate < publishedDate) {
      throw new Error('Published blog article "' + post.slug + '" has invalid publication or modification dates.');
    }
    if (post.seo_description.length < 50 || post.seo_description.length > 170) {
      throw new Error('Published blog article "' + post.slug + '" needs a unique SEO description between 50 and 170 characters.');
    }
    if (post.image_alt.trim().toLowerCase() === String(post.title).trim().toLowerCase()) {
      throw new Error('Published blog article "' + post.slug + '" needs descriptive image alt text, not a repeated title.');
    }
    if (!(post.body.match(/^##\s+/gm) || []).length) {
      throw new Error('Published blog article "' + post.slug + '" needs at least one H2 section.');
    }
    const imagePath = String(post.featured_image).replace(/^\/+/, '');
    const imageExists = [path.join(ROOT, imagePath), path.join(ROOT, 'public', imagePath)].some(candidate => fs.existsSync(candidate));
    if (!imageExists) throw new Error('Featured image not found for blog article "' + post.slug + '": ' + post.featured_image);
    const localLinks = [...post.body.matchAll(/\]\(\/blog\/([^/)#?]+)(?:[#?][^)]*)?\)/g)];
    for (const match of localLinks) {
      const targetSlug = match[1].replace(/\.html$/i, '');
      if (!publishedSlugs.has(targetSlug)) {
        throw new Error('Broken internal blog link in "' + post.slug + '": ' + match[1]);
      }
    }
  }
  return posts;
}
function cards(posts) {
  return posts.map(p => {
    const url = '/blog/' + p.slug + '.html';
    const image = p.featured_image || '/images/blog-system-prompts.svg';
    return '<article data-blog-card data-category="' + esc(p.category || 'AI Guides') + '" data-title="' + esc(p.title.toLowerCase()) + '" class="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden flex flex-col">' +
      '<a href="' + url + '" class="block bg-slate-900"><img src="' + esc(image) + '" alt="' + esc(p.image_alt || p.title) + '" class="w-full h-48 object-cover" width="1200" height="675" loading="lazy" decoding="async" onerror="this.onerror=null;this.src=\'' + FALLBACK_IMAGE + '\'"></a>' +
      '<div class="p-6 flex flex-col flex-grow"><span class="text-xs font-semibold text-indigo-400 mb-2">' + esc(p.category || 'AI Guides') + '</span>' +
      '<h3 class="text-lg font-bold text-white mb-3">' + esc(p.title) + '</h3><p class="text-slate-400 text-sm mb-5 flex-grow">' + esc(p.description || '') + '</p>' +
      '<a href="' + url + '" class="text-indigo-400 font-semibold text-sm">Read article <i class="fa-solid fa-arrow-right ml-1"></i></a></div></article>';
  }).join('\n');
}
function article(p, posts) {
  const url = BASE + '/blog/' + p.slug + '.html';
  const title = p.seo_title || p.title;
  const pageTitle = /\s\|\sPromptVerse AI$/i.test(title) ? title : title + ' | PromptVerse AI';
  const description = p.seo_description || p.description || '';
  const headings = [];
  const tokens = md.parse(p.body || '', {});
  let removedBodyH1 = false;
  for (let i=0;i<tokens.length;i++) {
    if (tokens[i].type === 'heading_open' && tokens[i].tag === 'h1' && !removedBodyH1) {
      // The page template supplies the article's single H1. Remove a legacy
      // title heading from Markdown so the rendered page never has two H1s.
      tokens.splice(i, 3);
      i--;
      removedBodyH1 = true;
      continue;
    }
    if (tokens[i].type === 'heading_open' && (tokens[i].tag === 'h2' || tokens[i].tag === 'h3')) {
      const inline = tokens[i+1];
      const text = inline && inline.content || '';
      const id = slugify(text);
      tokens[i].attrSet('id', id);
      headings.push({text,id,level:tokens[i].tag});
    }
  }
  const rendered = md.renderer.render(tokens, md.options, {});
  const toc = headings.length ? '<aside class="md:sticky md:top-6 md:self-start bg-slate-900 border border-slate-800 rounded-2xl p-5"><h2 class="font-bold mb-4">On this page</h2><ol class="space-y-3 list-decimal list-inside text-sm">' + headings.map(h => '<li><a class="text-indigo-300 hover:text-indigo-200" href="#' + esc(h.id) + '">' + esc(h.text) + '</a></li>').join('') + '</ol></aside>' : '';
  const image = p.featured_image || '/images/blog-system-prompts.svg';
  const imageUrl = /^https?:\/\//i.test(image) ? image : BASE + (image.startsWith('/') ? image : '/' + image);
  const date = dateOnly(p.date);
  const modifiedDate = dateOnly(p.date_modified || p.date);
  const dateLabel = modifiedDate && modifiedDate > date
    ? 'Published ' + date + ' · Updated ' + modifiedDate
    : 'Published ' + date;
  const relatedPosts = posts.filter(item => item.slug !== p.slug)
    .sort((a,b) => Number(b.category === p.category) - Number(a.category === p.category))
    .slice(0,3);
  const relatedMarkup = relatedPosts.length ? '<section class="border-t border-slate-800 mt-10 pt-8"><h2 class="text-xl font-bold mb-4">Related guides</h2><ul class="space-y-3">' + relatedPosts.map(item => '<li><a class="text-indigo-300 hover:text-indigo-200 underline" href="/blog/' + esc(item.slug) + '.html">' + esc(item.title) + '</a><p class="text-sm text-slate-400 mt-1">' + esc(item.description || '') + '</p></li>').join('') + '</ul></section>' : '';
  const schema = {'@context':'https://schema.org','@type':'Article','headline':p.title,'description':description,'image':imageUrl,'mainEntityOfPage':url,'articleSection':p.category || 'AI Guides','author':{'@type':'Person','name':'Muhammad Huzaima','url':'https://promptverse-official.vercel.app/about.html'},'publisher':{'@type':'Organization','name':'PromptVerse AI'}};
  if (date) schema.datePublished = date;
  if (modifiedDate) schema.dateModified = modifiedDate;
  return '<!doctype html><html lang="en" class="dark"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="google-adsense-account" content="ca-pub-4485609330386151"><script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-4485609330386151" crossorigin="anonymous"></script><script async src="https://www.googletagmanager.com/gtag/js?id=G-9KQMHVC90N"></script><script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag("js",new Date());gtag("config","G-9KQMHVC90N");</script>' +
    '<title>' + esc(pageTitle) + '</title><meta name="description" content="' + esc(description) + '"><link rel="canonical" href="' + url + '"><meta name="robots" content="index,follow">' +
    '<meta property="og:type" content="article"><meta property="og:title" content="' + esc(title) + '"><meta property="og:description" content="' + esc(description) + '"><meta property="og:url" content="' + url + '"><meta property="og:image" content="' + esc(/\.(png|jpe?g|webp)$/i.test(imageUrl) ? imageUrl : BASE + '/images/og-share.png') + '"><meta property="og:image:alt" content="' + esc(p.image_alt) + '"><meta property="article:published_time" content="' + date + '"><meta property="article:modified_time" content="' + modifiedDate + '">' +
    '<meta name="twitter:card" content="summary_large_image"><meta name="twitter:image:alt" content="' + esc(p.image_alt) + '"><script type="application/ld+json">' + JSON.stringify(schema) + '</scr' + 'ipt><script src="https://cdn.tailwindcss.com"></scr' + 'ipt><link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css">' +
    '<style>article.prose table{display:block;max-width:100%;overflow-x:auto;border-collapse:collapse;margin:1rem 0;font-size:.875rem}article.prose th,article.prose td{border:1px solid #334155;padding:8px 10px;text-align:left;vertical-align:top}article.prose pre{white-space:pre-wrap;overflow-wrap:anywhere;background:#0f172a;border:1px solid #1e293b;border-radius:12px;padding:14px;margin:1rem 0;font-size:.875rem;line-height:1.7;color:#e2e8f0}article.prose h2{font-size:1.6rem;font-weight:700;color:#fff;margin:2.2rem 0 1rem}article.prose h3{font-size:1.25rem;font-weight:700;color:#fff;margin:1.6rem 0 .8rem}article.prose p,article.prose li{color:#cbd5e1;line-height:2;margin:.8rem 0}article.prose a{color:#a5b4fc;text-decoration:underline}article.prose ul,article.prose ol{padding-left:1.5rem;list-style:disc}article.prose blockquote{border-left:3px solid #6366f1;padding-left:1rem;color:#cbd5e1}</style></head>' +
    '<body class="bg-slate-950 text-slate-100 min-h-screen"><header class="border-b border-slate-800"><div class="max-w-6xl mx-auto px-5 py-5 flex justify-between"><a href="/" class="font-bold text-xl"><span class="text-indigo-400">Prompt</span>Verse AI</a><nav class="flex gap-5 text-sm text-slate-300"><a href="/#prompts">Prompts</a><a href="/#ai-tools">Tools</a><a href="/#blog" class="text-indigo-300">Blog</a></nav></div></header>' +
    '<main class="max-w-6xl mx-auto px-5 py-12"><div class="max-w-4xl mx-auto"><a href="/#blog" class="text-indigo-300 text-sm">← All articles</a><div class="mt-8 mb-6"><span class="text-indigo-300 text-sm font-semibold">' + esc(p.category || 'AI Guides') + '</span><h1 class="text-3xl md:text-5xl font-extrabold leading-tight mt-3 mb-5">' + esc(p.title) + '</h1><p class="text-sm text-slate-500">' + esc(dateLabel) + ' · <a href="/about.html">Muhammad Huzaima</a></p></div>' +
    '<img src="' + esc(image) + '" alt="' + esc(p.image_alt || p.title) + '" class="w-full aspect-[16/8] object-cover rounded-3xl border border-slate-800 mb-8" width="1200" height="675" decoding="async" onerror="this.onerror=null;this.src=\'' + FALLBACK_IMAGE + '\'">' +
    '<div class="grid md:grid-cols-[230px_1fr] gap-10">' + toc + '<article class="prose min-w-0">' + rendered + relatedMarkup + '<div class="border-t border-slate-800 mt-10 pt-7"><h2 class="font-bold text-xl mb-4">Explore PromptVerse AI</h2><div class="flex flex-wrap gap-3"><a href="/#prompts" class="px-4 py-2 rounded-xl bg-slate-800 text-sm">AI Prompts</a><a href="/#ai-tools" class="px-4 py-2 rounded-xl bg-slate-800 text-sm">Free Web Tools</a><a href="/#blog" class="px-4 py-2 rounded-xl bg-indigo-600 text-sm">More AI Guides</a></div></div></article></div></div></main>' +
    '<footer class="border-t border-slate-800"><div class="max-w-6xl mx-auto px-5 py-8 flex flex-col sm:flex-row flex-wrap items-center justify-between gap-4 text-sm text-slate-400"><a href="/" class="text-indigo-300 font-semibold">PromptVerse AI</a><nav aria-label="Footer" class="flex flex-wrap justify-center gap-x-5 gap-y-3"><a href="/about.html" class="hover:text-white">About Us</a><a href="/editorial-policy.html" class="hover:text-white">Editorial Policy</a><a href="/privacy-policy.html" class="hover:text-white">Privacy Policy</a><a href="/terms-and-disclaimer.html" class="hover:text-white">Terms &amp; Disclaimer</a><a href="/contact.html" class="hover:text-white">Contact</a></nav><span>Free AI prompts, tools and practical guides.</span></div></footer></body></html>';
}
function archivePage(posts) {
  const cardsMarkup = posts.map(p => {
    const image = p.featured_image || '/images/blog-system-prompts.svg';
    const published = dateOnly(p.date);
    const modified = dateOnly(p.date_modified || p.date);
    const dateLabel = modified && modified > published
      ? 'Updated ' + modified
      : 'Published ' + published;
    const url = '/blog/' + p.slug + '.html';
    return '<article class="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden flex flex-col">' +
      '<a href="' + url + '" aria-label="Read ' + esc(p.title) + '"><img src="' + esc(image) + '" alt="' + esc(p.image_alt) + '" width="1200" height="675" loading="lazy" decoding="async" class="w-full aspect-video object-cover"></a>' +
      '<div class="p-6 flex flex-col flex-1"><span class="text-xs font-semibold uppercase tracking-wide text-indigo-300">' + esc(p.category || 'AI Guides') + '</span>' +
      '<h2 class="text-xl font-bold text-white mt-3 mb-3"><a href="' + url + '" class="hover:text-indigo-300">' + esc(p.title) + '</a></h2>' +
      '<p class="text-sm text-slate-400 leading-7 flex-1">' + esc(p.description) + '</p>' +
      '<div class="mt-5 flex items-center justify-between gap-3"><time class="text-xs text-slate-500" datetime="' + modified + '">' + esc(dateLabel) + '</time><a href="' + url + '" class="text-sm font-semibold text-indigo-300">Read guide →</a></div></div></article>';
  }).join('\n');
  const schema = {'@context':'https://schema.org','@type':'CollectionPage','name':'PromptVerse AI Guides','description':'Practical guides to AI prompts, tools, content workflows, privacy and responsible AI use.','url':BASE + '/blog/','mainEntity':{'@type':'ItemList','itemListElement':posts.map((p,i)=>({'@type':'ListItem','position':i+1,'url':BASE + '/blog/' + p.slug + '.html','name':p.title}))}};
  return '<!doctype html><html lang="en" class="dark"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<meta name="google-adsense-account" content="ca-pub-4485609330386151"><script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-4485609330386151" crossorigin="anonymous"></script><script async src="https://www.googletagmanager.com/gtag/js?id=G-9KQMHVC90N"></script><script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag("js",new Date());gtag("config","G-9KQMHVC90N");</script>' + 
    '<title>AI Guides & Tutorials | PromptVerse AI</title><meta name="description" content="Browse practical PromptVerse guides on ChatGPT prompts, AI tools, image generation, content marketing, privacy and fact-checking.">' +
    '<link rel="canonical" href="' + BASE + '/blog/"><meta name="robots" content="index,follow">' +
    '<meta property="og:type" content="website"><meta property="og:site_name" content="PromptVerse AI"><meta property="og:title" content="AI Guides & Tutorials | PromptVerse AI"><meta property="og:description" content="Practical guides for using AI prompts and tools thoughtfully."><meta property="og:url" content="' + BASE + '/blog/"><meta property="og:image" content="' + BASE + '/images/og-share.png">' +
    '<meta name="twitter:card" content="summary"><meta name="twitter:title" content="AI Guides & Tutorials | PromptVerse AI"><meta name="twitter:description" content="Practical guides for using AI prompts and tools thoughtfully."><script type="application/ld+json">' + JSON.stringify(schema) + '</scr' + 'ipt><script src="https://cdn.tailwindcss.com"></scr' + 'ipt>' +
    '<style>body{font-family:Inter,ui-sans-serif,system-ui,sans-serif}</style></head><body class="bg-slate-950 text-slate-100 min-h-screen">' +
    '<header class="border-b border-slate-800"><div class="max-w-6xl mx-auto px-5 py-5 flex justify-between items-center"><a href="/" class="font-bold text-xl"><span class="text-indigo-400">Prompt</span>Verse AI</a><nav class="flex gap-5 text-sm text-slate-300"><a href="/#prompts">Prompts</a><a href="/#ai-tools">Tools</a><a href="/#blog" class="text-indigo-300">Home</a></nav></div></header>' +
    '<main class="max-w-6xl mx-auto px-5 py-12"><div class="max-w-3xl mb-10"><p class="text-xs font-semibold uppercase tracking-widest text-indigo-300">PromptVerse Library</p><h1 class="text-4xl md:text-5xl font-extrabold mt-3 mb-4">AI Guides & Tutorials</h1><p class="text-slate-300 leading-8">Practical, carefully structured guides for writing prompts, evaluating AI tools, creating content and checking AI-assisted work. Each article includes examples, limitations and links for further reading.</p><p class="text-sm text-slate-500 mt-4">' + posts.length + ' published guides</p></div>' +
    '<section aria-label="All PromptVerse articles" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">' + cardsMarkup + '</section></main>' +
    '<footer class="border-t border-slate-800"><div class="max-w-6xl mx-auto px-5 py-8 flex flex-wrap items-center justify-between gap-4 text-sm text-slate-400"><a href="/" class="text-indigo-300 font-semibold">PromptVerse AI</a><nav aria-label="Footer" class="flex flex-wrap gap-5"><a href="/about.html">About Us</a><a href="/editorial-policy.html">Editorial Policy</a><a href="/privacy-policy.html">Privacy Policy</a><a href="/terms-and-disclaimer.html">Terms &amp; Disclaimer</a><a href="/contact.html">Contact</a></nav></div></footer></body></html>';
}

function main() {
  const posts = readPosts();
  fs.rmSync(OUT, {recursive:true, force:true});
  fs.mkdirSync(OUT, {recursive:true});
  for (const name of fs.readdirSync(ROOT)) {
    // Source and config files stay in the repo and are not published.
    if (['.git','.github','.gitignore','.pages.yml','node_modules','dist','.vercel','public','promptverse-ai.zip','README-CMS.md',
         'App.jsx','ProtectedRoute.jsx','src','scripts','content','package.json','package-lock.json','vercel.json'].includes(name)) continue;
    fs.cpSync(path.join(ROOT,name), path.join(OUT,name), {recursive:true});
  }

  // Vercel serves files from the configured output directory itself.
  // Copy the contents of /public to that root so URLs such as /uploads/image.avif
  // resolve correctly instead of being nested under /public/uploads/.
  const requiredPublicFiles = ['about.html','privacy-policy.html','terms-and-disclaimer.html','editorial-policy.html','contact.html','robots.txt','sitemap.xml','ads.txt'];
  for (const file of requiredPublicFiles) {
    if (!fs.existsSync(path.join(OUT, file))) throw new Error('Required public file was not copied to dist: ' + file);
  }
  const adsTxt = fs.readFileSync(path.join(OUT, 'ads.txt'), 'utf8').trim();
  if (adsTxt !== 'google.com, pub-4485609330386151, DIRECT, f08c47fec0942fa0') throw new Error('ads.txt does not contain the expected Google publisher record.');
  const robotsTxt = fs.readFileSync(path.join(OUT, 'robots.txt'), 'utf8');
  if (!robotsTxt.includes('Allow: /') || !robotsTxt.includes('https://promptverse-official.vercel.app/sitemap.xml')) throw new Error('robots.txt is missing the public sitemap reference.');

  const publicDir = path.join(ROOT, 'public');
  if (fs.existsSync(publicDir)) {
    for (const name of fs.readdirSync(publicDir)) {
      fs.cpSync(path.join(publicDir, name), path.join(OUT, name), {recursive:true});
    }
  }
  const indexPath = path.join(OUT,'index.html');
  if (posts.length && fs.existsSync(indexPath)) {
    let html = fs.readFileSync(indexPath,'utf8');
    const sectionStart = html.indexOf('<section id="blog"');
    const gridOpen = '<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">';
    const gridStart = sectionStart === -1 ? -1 : html.indexOf(gridOpen, sectionStart);
    if (gridStart !== -1) {
      const contentStart = gridStart + gridOpen.length;
      const divTags = /<\/?div\b[^>]*>/gi;
      divTags.lastIndex = contentStart;
      let depth = 1;
      let closeStart = -1;
      let match;
      while ((match = divTags.exec(html)) && depth > 0) {
        if (/^<div\b/i.test(match[0])) depth++;
        else depth--;
        if (depth === 0) closeStart = match.index;
      }
      if (closeStart !== -1) {
        const cardsHtml = cards(posts);
        html = html.slice(0, contentStart) + cardsHtml + html.slice(closeStart);
        const gridCloseEnd = contentStart + cardsHtml.length + '</div>'.length;
        if (!html.includes('Browse all articles')) html = html.slice(0, gridCloseEnd) +
          '\n<div class="mt-8 text-center"><a href="/blog/" class="inline-flex items-center gap-2 rounded-xl border border-indigo-500/40 px-5 py-3 text-sm font-semibold text-indigo-300 hover:bg-indigo-500/10">Browse all articles <span aria-hidden="true">→</span></a></div>\n' +
          html.slice(gridCloseEnd);
      }
    }
    fs.writeFileSync(indexPath,html);
  }
  for (const p of posts) {
    const file = path.join(OUT,'blog',p.slug+'.html');
    fs.mkdirSync(path.dirname(file),{recursive:true});
    fs.writeFileSync(file,article(p, posts));
  }
  const archivePath = path.join(OUT,'blog','index.html');
  fs.mkdirSync(path.dirname(archivePath),{recursive:true});
  fs.writeFileSync(archivePath, archivePage(posts));
  const sitemapPath = path.join(OUT,'sitemap.xml');
  if (fs.existsSync(sitemapPath)) {
    let xml = fs.readFileSync(sitemapPath,'utf8').replace(/<url>\s*<loc>[^<]*\/blog\/[^<]*<\/loc>[\s\S]*?<\/url>/g,'');
    const archiveUrl = BASE + '/blog/';
    const latestModified = posts.map(p => dateOnly(p.date_modified || p.date)).filter(Boolean).sort().pop() || '';
    if (!xml.includes('<loc>'+archiveUrl+'</loc>')) {
      const lastmodTag = latestModified ? '<lastmod>'+latestModified+'</lastmod>' : '';
      xml = xml.replace('</urlset>','  <url><loc>'+archiveUrl+'</loc>'+lastmodTag+'<changefreq>weekly</changefreq><priority>0.8</priority></url>\n</urlset>');
    }
    for (const p of posts) {
      const url = BASE + '/blog/' + p.slug + '.html';
      if (!xml.includes('<loc>'+url+'</loc>')) {
        const lastmod = dateOnly(p.date_modified || p.date);
        const lastmodTag = lastmod ? '<lastmod>'+lastmod+'</lastmod>' : '';
        xml = xml.replace('</urlset>','  <url><loc>'+url+'</loc>'+lastmodTag+'<changefreq>monthly</changefreq><priority>0.7</priority></url>\n</urlset>');
      }
    }
    fs.writeFileSync(sitemapPath,xml);
  }
  const finalSitemap = fs.readFileSync(sitemapPath, 'utf8');
  if (/\\n/.test(finalSitemap)) throw new Error('Generated sitemap contains a literal \n sequence.');
  const sitemapUrls = [...finalSitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1]);
  const expectedUrls = [
    BASE + '/',
    BASE + '/blog/',
    ...posts.map(post => BASE + '/blog/' + post.slug + '.html'),
    BASE + '/about.html',
    BASE + '/privacy-policy.html',
    BASE + '/terms-and-disclaimer.html',
    BASE + '/editorial-policy.html',
    BASE + '/contact.html'
  ];
  if (sitemapUrls.length !== expectedUrls.length || new Set(sitemapUrls).size !== sitemapUrls.length) {
    throw new Error('Sitemap must contain exactly ' + expectedUrls.length + ' unique public URLs; found ' + sitemapUrls.length + '.');
  }
  const missingUrls = expectedUrls.filter(url => !sitemapUrls.includes(url));
  const unexpectedUrls = sitemapUrls.filter(url => !expectedUrls.includes(url));
  if (missingUrls.length || unexpectedUrls.length) {
    throw new Error('Sitemap URL mismatch. Missing: ' + missingUrls.join(', ') + '. Unexpected: ' + unexpectedUrls.join(', '));
  }
  for (const url of expectedUrls) {
    const pathname = new URL(url).pathname;
    const outputPath = pathname === '/' ? path.join(OUT, 'index.html')
      : pathname === '/blog/' ? path.join(OUT, 'blog', 'index.html')
      : path.join(OUT, pathname.replace(/^\//, ''));
    if (!fs.existsSync(outputPath)) throw new Error('Sitemap URL has no matching build output: ' + url);
  }
  if (fs.readFileSync(path.join(OUT, 'ads.txt'), 'utf8').trim() !== 'google.com, pub-4485609330386151, DIRECT, f08c47fec0942fa0') {
    throw new Error('Final build output has an invalid ads.txt publisher record.');
  }
  console.log('PromptVerse build complete. Published CMS articles:',posts.length);
  console.log('Verified sitemap URLs and build outputs:', sitemapUrls.length);
}
main();
