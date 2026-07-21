import sharp from 'sharp';
import { join } from 'path';

const src = 'C:\\Users\\Admin\\Downloads\\Gemini_Generated_Image_tkde3mtkde3mtkde-removebg-preview.png';

const sizes = [
  { size: 192, name: 'icon-192.png' },
  { size: 512, name: 'icon-512.png' },
  { size: 180, name: 'apple-touch-icon.png' },
  { size: 16, name: 'favicon-16.png' },
  { size: 32, name: 'favicon-32.png' },
];

async function generate() {
  const outDir = join(process.cwd(), 'public', 'icons');
  for (const { size, name } of sizes) {
    await sharp(src)
      .resize(size, size, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .png()
      .toFile(join(outDir, name));
    console.log(`Generated ${name} (${size}x${size})`);
  }
  console.log('Done.');
}

generate().catch(console.error);
