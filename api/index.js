const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'og-image-generator', version: '1.0.0' });
});

// Generate OG image from parameters
app.get('/api/v1/og', async (req, res) => {
  try {
    const {
      title = 'Hello World',
      subtitle = '',
      theme = 'dark',
      bgColor = '',
      textColor = '',
      accentColor = '',
      logo = '',
      font = 'inter',
      width = 1200,
      height = 630
    } = req.query;

    const puppeteer = require('puppeteer');
    const browser = await puppeteer.launch({
      headless: 'new',
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage']
    });

    const page = await browser.newPage();
    await page.setViewport({ width: parseInt(width), height: parseInt(height) });

    const themes = {
      dark: { bg: '#1a1a2e', text: '#ffffff', accent: '#e94560' },
      light: { bg: '#f5f5f5', text: '#1a1a2e', accent: '#0f3460' },
      gradient: { bg: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', text: '#ffffff', accent: '#ffffff' },
      sunset: { bg: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)', text: '#ffffff', accent: '#ffffff' },
      ocean: { bg: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)', text: '#1a1a2e', accent: '#1a1a2e' },
      forest: { bg: 'linear-gradient(135deg, #11998e 0%, #38ef7d 100%)', text: '#ffffff', accent: '#ffffff' },
      minimal: { bg: '#ffffff', text: '#1a1a2e', accent: '#000000' },
      brand: { bg: '#0066ff', text: '#ffffff', accent: '#ffcc00' }
    };

    const t = themes[theme] || themes.dark;
    const bg = bgColor || t.bg;
    const text = textColor || t.text;
    const accent = accentColor || t.accent;

    const fonts = {
      inter: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;700;900&display=swap',
      roboto: 'https://fonts.googleapis.com/css2?family=Roboto:wght@400;700;900&display=swap',
      montserrat: 'https://fonts.googleapis.com/css2?family=Montserrat:wght@400;700;900&display=swap',
      playfair: 'https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;700;900&display=swap'
    };

    const fontFamily = font === 'roboto' ? 'Roboto' :
                       font === 'montserrat' ? 'Montserrat' :
                       font === 'playfair' ? 'Playfair Display' : 'Inter';

    const bgStyle = bg.includes('gradient') ? `background: ${bg}` : `background-color: ${bg}`;

    const html = `<!DOCTYPE html>
<html>
<head>
  <link href="${fonts[font] || fonts.inter}" rel="stylesheet">
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      ${bgStyle};
      width: ${width}px;
      height: ${height}px;
      display: flex;
      flex-direction: column;
      justify-content: center;
      align-items: center;
      font-family: '${fontFamily}', sans-serif;
      color: ${text};
      padding: 60px;
      position: relative;
      overflow: hidden;
    }
    .logo {
      position: absolute;
      top: 40px;
      left: 60px;
      max-width: 120px;
      max-height: 60px;
    }
    .accent-bar {
      width: 80px;
      height: 6px;
      background: ${accent};
      border-radius: 3px;
      margin-bottom: 30px;
    }
    .title {
      font-size: ${title.length > 40 ? '48' : title.length > 20 ? '56' : '64'}px;
      font-weight: 900;
      text-align: center;
      line-height: 1.2;
      max-width: 90%;
      word-wrap: break-word;
    }
    .subtitle {
      font-size: 28px;
      font-weight: 400;
      margin-top: 20px;
      opacity: 0.8;
      text-align: center;
      max-width: 80%;
    }
    .domain {
      position: absolute;
      bottom: 40px;
      right: 60px;
      font-size: 18px;
      opacity: 0.6;
    }
    .decoration {
      position: absolute;
      top: -100px;
      right: -100px;
      width: 400px;
      height: 400px;
      border-radius: 50%;
      background: ${accent};
      opacity: 0.05;
    }
    .decoration2 {
      position: absolute;
      bottom: -150px;
      left: -150px;
      width: 500px;
      height: 500px;
      border-radius: 50%;
      background: ${accent};
      opacity: 0.03;
    }
  </style>
</head>
<body>
  ${logo ? `<img class="logo" src="${logo}" alt="logo">` : ''}
  <div class="decoration"></div>
  <div class="decoration2"></div>
  <div class="accent-bar"></div>
  <div class="title">${escapeHtml(title)}</div>
  ${subtitle ? `<div class="subtitle">${escapeHtml(subtitle)}</div>` : ''}
</body>
</html>`;

    await page.setContent(html, { waitUntil: 'networkidle0' });
    
    // Wait for font to load
    await page.evaluateHandle('document.fonts.ready');
    await new Promise(r => setTimeout(r, 500));

    const buffer = await page.screenshot({
      type: 'png',
      clip: { x: 0, y: 0, width: parseInt(width), height: parseInt(height) }
    });

    await browser.close();

    res.set({
      'Content-Type': 'image/png',
      'Cache-Control': 'public, max-age=86400',
      'X-Image-Width': width,
      'X-Image-Height': height
    });
    res.send(buffer);

  } catch (error) {
    console.error('Error generating OG image:', error);
    res.status(500).json({ error: 'Failed to generate image', message: error.message });
  }
});

// Generate from URL (parse page metadata)
app.get('/api/v1/og/from-url', async (req, res) => {
  try {
    const { url } = req.query;
    if (!url) {
      return res.status(400).json({ error: 'url parameter is required' });
    }

    const puppeteer = require('puppeteer');
    const browser = await puppeteer.launch({
      headless: 'new',
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage']
    });

    const page = await browser.newPage();
    await page.goto(url, { waitUntil: 'networkidle0', timeout: 15000 });

    const metadata = await page.evaluate(() => {
      const getMeta = (name) => {
        const el = document.querySelector(`meta[property="${name}"]`) ||
                   document.querySelector(`meta[name="${name}"]`);
        return el ? el.getAttribute('content') : '';
      };
      return {
        title: getMeta('og:title') || document.title || 'No Title',
        description: getMeta('og:description') || getMeta('description') || '',
        image: getMeta('og:image') || ''
      };
    });

    await browser.close();

    // Redirect to OG generator with parsed data
    const params = new URLSearchParams({
      title: metadata.title,
      subtitle: metadata.description.substring(0, 100),
      theme: 'dark'
    });
    res.redirect(`/api/v1/og?${params}`);

  } catch (error) {
    console.error('Error parsing URL:', error);
    res.status(500).json({ error: 'Failed to parse URL', message: error.message });
  }
});

// List available themes
app.get('/api/v1/themes', (req, res) => {
  res.json({
    themes: [
      { id: 'dark', name: 'Dark', description: 'Dark background with white text' },
      { id: 'light', name: 'Light', description: 'Light background with dark text' },
      { id: 'gradient', name: 'Gradient', description: 'Purple gradient background' },
      { id: 'sunset', name: 'Sunset', description: 'Pink to red gradient' },
      { id: 'ocean', name: 'Ocean', description: 'Blue to cyan gradient' },
      { id: 'forest', name: 'Forest', description: 'Green gradient' },
      { id: 'minimal', name: 'Minimal', description: 'White background, black text' },
      { id: 'brand', name: 'Brand', description: 'Blue background with yellow accent' }
    ]
  });
});

function escapeHtml(text) {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

app.listen(PORT, () => {
  console.log(`OG Image Generator API running on port ${PORT}`);
});

module.exports = app;
