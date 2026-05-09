# OG Image Generator API

Dynamic Open Graph image generation API. Creates beautiful social media preview images from parameters.

## Features
- 8 built-in themes (dark, light, gradient, sunset, ocean, forest, minimal, brand)
- Custom colors, fonts, logos
- URL parsing (generates OG image from any webpage)
- Standard 1200x630 output (customizable)
- PNG format, cached for 24h

## Endpoints

### GET /health
Health check.

### GET /api/v1/og
Generate OG image from parameters.

**Parameters:**
| Param | Type | Default | Description |
|-------|------|---------|-------------|
| title | string | "Hello World" | Main title text |
| subtitle | string | "" | Subtitle text |
| theme | string | "dark" | Theme: dark/light/gradient/sunset/ocean/forest/minimal/brand |
| bgColor | string | - | Custom background color (overrides theme) |
| textColor | string | - | Custom text color |
| accentColor | string | - | Custom accent color |
| logo | string | - | Logo URL |
| font | string | "inter" | Font: inter/roboto/montserrat/playfair |
| width | number | 1200 | Image width |
| height | number | 630 | Image height |

### GET /api/v1/og/from-url?url=...
Parse a URL and generate OG image from its metadata.

### GET /api/v1/themes
List available themes.

## Deploy
```bash
vercel deploy --yes
```

## License
MIT
