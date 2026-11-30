// pages/api/design-images.js
// Fetches high-quality architecture / interior photos from Wikimedia Commons.
// No API key required. Restricted to Commons "Featured pictures" for quality.

const TOPICS = [
  'interior',
  'living room',
  'staircase',
  'library interior',
  'modern architecture',
  'brutalist architecture',
  'art deco',
  'skyscraper',
  'cathedral interior',
  'bridge architecture',
  'courtyard',
  'museum architecture',
];

const API = 'https://commons.wikimedia.org/w/api.php';
const USER_AGENT = 'DesignPhotoSlideshow/1.0 (personal project)';

// Strip HTML tags and decode the few entities Commons commonly uses
function cleanText(html = '') {
  return html
    .replace(/<[^>]*>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

async function searchCommons(topic, offset) {
  const params = new URLSearchParams({
    action: 'query',
    format: 'json',
    generator: 'search',
    gsrnamespace: '6', // File: namespace
    gsrsearch: `${topic} filetype:bitmap incategory:"Featured pictures on Wikimedia Commons"`,
    gsrlimit: '40',
    gsroffset: String(offset),
    prop: 'imageinfo',
    iiprop: 'url|size|mime|extmetadata',
    iiurlwidth: '1920',
    origin: '*',
  });

  const response = await fetch(`${API}?${params}`, {
    headers: { 'User-Agent': USER_AGENT },
  });

  if (!response.ok) {
    throw new Error(`Wikimedia Commons responded with ${response.status}`);
  }

  const data = await response.json();
  return Object.values(data.query?.pages || {});
}

export default async function handler(req, res) {
  try {
    const topic = TOPICS[Math.floor(Math.random() * TOPICS.length)];

    // Try a random offset first for variety, then fall back to the start
    let pages = await searchCommons(topic, Math.floor(Math.random() * 60));
    if (pages.length === 0) {
      pages = await searchCommons(topic, 0);
    }

    const images = pages
      .map((page) => {
        const info = page.imageinfo?.[0];
        if (!info) return null;
        const meta = info.extmetadata || {};
        return {
          width: info.width,
          height: info.height,
          mime: info.mime,
          url: info.thumburl || info.url,
          pageUrl: info.descriptionurl,
          title: cleanText(meta.ObjectName?.value) || page.title.replace(/^File:/, ''),
          credit: [
            cleanText(meta.Artist?.value),
            cleanText(meta.LicenseShortName?.value),
          ]
            .filter(Boolean)
            .join(' · '),
        };
      })
      .filter(
        (img) =>
          img &&
          img.mime === 'image/jpeg' &&
          img.width >= 1600 &&
          img.width > img.height // landscape only, so it fills the screen
      )
      .map(({ url, pageUrl, title, credit }) => ({ url, pageUrl, title, credit }))
      .sort(() => Math.random() - 0.5); // shuffle

    res.setHeader('Cache-Control', 'no-store');
    res.status(200).json({ topic, images });
  } catch (error) {
    console.error('Error fetching design images:', error);
    res.status(500).json({
      error: 'Failed to fetch images',
      details: error.message,
    });
  }
}
