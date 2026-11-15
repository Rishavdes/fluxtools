import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const BASE_URL = 'https://fluxtools.app';
const PUBLIC_DIR = path.join(__dirname, '../public');
const BLOG_CONTENT_DIR = path.join(__dirname, '../src/content/blog');

// Define static routes
const staticRoutes = [
  '',
  '/tools',
  '/pricing',
  '/about',
  '/privacy',
  '/terms',
  '/history',
  '/copilot-bridge',
  '/flux-ai',
  '/blog',
  '/category/pdf',
  '/category/image',
  '/category/text',
  '/category/developer',
  '/category/converters',
  '/category/calculators',
  '/alternative-to/ilovepdf',
  '/alternative-to/smallpdf',
  '/alternative-to/adobe-acrobat',
  '/alternative-to/pdf2go',
  '/alternative-to/sodapdf'
];

// Define tool routes
const toolRoutes = [
  '/tools/scan-to-pdf',
  '/tools/merge-pdf',
  '/tools/split-pdf',
  '/tools/remove-pages',
  '/tools/compress-pdf',
  '/tools/rotate-pdf',
  '/tools/add-page-numbers',
  '/tools/add-watermark',
  '/tools/protect-pdf',
  '/tools/unlock-pdf',
  '/tools/pdf-to-word',
  '/tools/pdf-to-text',
  '/tools/pdf-to-markdown',
  '/tools/pdf-to-jpg',
  '/tools/jpg-to-pdf',
  '/tools/extract-pages',
  '/tools/organize-pdf',
  '/tools/crop-pdf',
  '/tools/sign-pdf',
  '/tools/compare-pdf',
  '/tools/ocr-pdf',
  '/tools/html-to-pdf',
  '/tools/edit-pdf',
  '/tools/image-compressor',
  '/tools/image-resizer',
  '/tools/image-converter',
  '/tools/image-cropper',
  '/tools/image-to-base64',
  '/tools/batch-image',
  '/tools/bg-remover',
  '/tools/word-counter',
  '/tools/case-converter',
  '/tools/lorem-ipsum',
  '/tools/text-diff',
  '/tools/find-replace',
  '/tools/text-to-speech',
  '/tools/json-formatter',
  '/tools/base64-tool',
  '/tools/regex-tester',
  '/tools/gradient-generator',
  '/tools/color-picker',
  '/tools/code-minifier',
  '/tools/markdown-html',
  '/tools/csv-json',
  '/tools/kundli-studio',
  '/tools/age-calculator',
  '/tools/password-generator',
  '/tools/qr-code-generator',
  '/tools/unit-converter',
  '/tools/percentage-calculator'
];

// Helper to extract frontmatter metadata from markdown
function parseMarkdownMetadata(filePath) {
  try {
    const fileContent = fs.readFileSync(filePath, 'utf-8');
    const frontmatterMatch = fileContent.match(/^---([\s\S]+?)---/);
    if (!frontmatterMatch) return null;

    const yaml = frontmatterMatch[1];
    
    const getValue = (key) => {
      const regex = new RegExp(`${key}:\\s*(?:"([^"]+)"|'([^']+)'|([^\n]+))`);
      const match = yaml.match(regex);
      if (!match) return '';
      return (match[1] || match[2] || match[3] || '').trim();
    };

    return {
      title: getValue('title'),
      description: getValue('description'),
      date: getValue('date'),
      category: getValue('category'),
      author: getValue('author')
    };
  } catch (error) {
    console.error(`Error parsing frontmatter for ${filePath}:`, error);
    return null;
  }
}

function generateSEOAssets() {
  console.log('Generating sitemap and RSS feed...');
  
  const urls = [];
  const blogPosts = [];

  // 1. Add static routes
  staticRoutes.forEach(route => {
    urls.push({
      loc: `${BASE_URL}${route}`,
      changefreq: route === '' ? 'daily' : 'weekly',
      priority: route === '' ? '1.0' : '0.6'
    });
  });

  // 2. Add tool routes
  toolRoutes.forEach(route => {
    urls.push({
      loc: `${BASE_URL}${route}`,
      changefreq: 'weekly',
      priority: '0.8'
    });
  });

  // 3. Scan dynamic blog posts
  try {
    if (fs.existsSync(BLOG_CONTENT_DIR)) {
      const files = fs.readdirSync(BLOG_CONTENT_DIR);
      files.forEach(file => {
        if (file.endsWith('.md')) {
          const slug = file.replace(/\.md$/, '');
          const filePath = path.join(BLOG_CONTENT_DIR, file);
          const meta = parseMarkdownMetadata(filePath);
          
          urls.push({
            loc: `${BASE_URL}/blog/${slug}`,
            changefreq: 'weekly',
            priority: '0.7'
          });

          if (meta) {
            blogPosts.push({
              slug,
              title: meta.title,
              description: meta.description,
              date: meta.date,
              author: meta.author || 'FluxTools Team'
            });
          }
        }
      });
    }
  } catch (error) {
    console.error('Error reading blog content directory:', error);
  }

  // Ensure public directory exists
  if (!fs.existsSync(PUBLIC_DIR)) {
    fs.mkdirSync(PUBLIC_DIR, { recursive: true });
  }

  // --- GENERATE SITEMAP ---
  let sitemapXml = '<?xml version="1.0" encoding="UTF-8"?>\n';
  sitemapXml += '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n';
  urls.forEach(url => {
    sitemapXml += '  <url>\n';
    sitemapXml += `    <loc>${url.loc}</loc>\n`;
    sitemapXml += `    <changefreq>${url.changefreq}</changefreq>\n`;
    sitemapXml += `    <priority>${url.priority}</priority>\n`;
    sitemapXml += '  </url>\n';
  });
  sitemapXml += '</urlset>\n';

  fs.writeFileSync(path.join(PUBLIC_DIR, 'sitemap.xml'), sitemapXml);
  console.log(`Sitemap generated successfully with ${urls.length} URLs!`);

  // --- GENERATE RSS FEED ---
  // Sort posts by date descending
  blogPosts.sort((a, b) => new Date(b.date) - new Date(a.date));

  const buildDate = new Date().toUTCString();
  let rssXml = '<?xml version="1.0" encoding="UTF-8" ?>\n';
  rssXml += '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">\n';
  rssXml += '  <channel>\n';
  rssXml += '    <title>FluxTools Blog</title>\n';
  rssXml += `    <link>${BASE_URL}/blog</link>\n`;
  rssXml += '    <description>The next generation of digital utilities and AI tools. Lightning-fast, completely free, and mathematically private.</description>\n';
  rssXml += '    <language>en-us</language>\n';
  rssXml += `    <lastBuildDate>${buildDate}</lastBuildDate>\n`;
  rssXml += `    <atom:link href="${BASE_URL}/rss.xml" rel="self" type="application/rss+xml" />\n`;

  blogPosts.forEach(post => {
    const pubDate = new Date(post.date).toUTCString();
    rssXml += '    <item>\n';
    rssXml += `      <title>${escapeXml(post.title)}</title>\n`;
    rssXml += `      <link>${BASE_URL}/blog/${post.slug}</link>\n`;
    rssXml += `      <guid>${BASE_URL}/blog/${post.slug}</guid>\n`;
    rssXml += `      <pubDate>${pubDate}</pubDate>\n`;
    rssXml += `      <author>${escapeXml(post.author)}</author>\n`;
    rssXml += `      <description>${escapeXml(post.description)}</description>\n`;
    rssXml += '    </item>\n';
  });

  rssXml += '  </channel>\n';
  rssXml += '</rss>\n';

  fs.writeFileSync(path.join(PUBLIC_DIR, 'rss.xml'), rssXml);
  console.log(`RSS Feed generated successfully with ${blogPosts.length} posts!`);
}

function escapeXml(unsafe) {
  return unsafe.replace(/[<>&'"]/g, (c) => {
    switch (c) {
      case '<': return '&lt;';
      case '>': return '&gt;';
      case '&': return '&amp;';
      case '\'': return '&apos;';
      case '"': return '&quot;';
    }
  });
}

generateSEOAssets();
