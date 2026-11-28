import { readBlob } from './data-source.js';

const spriteNames = ['panel', 'button', 'portrait-frame'];

async function loadSprite(asset, signal) {
  const blob = await readBlob('/files/' + asset.file.id, signal);
  if (blob.type !== 'image/png') throw new Error('Expected a PNG UI sprite');

  const bitmap = await createImageBitmap(blob);
  try {
    if (bitmap.width !== asset.width || bitmap.height !== asset.height) throw new Error('UI sprite dimensions changed');
    const crop = asset.imageCropTopLeft;
    if (!crop) return { blob };
    const { x, y, width, height } = crop;
    const sourceSlices = [asset.slice.top, asset.slice.right, asset.slice.bottom, asset.slice.left];
    if (![x, y, width, height, ...sourceSlices].every(Number.isInteger)
        || x < 0 || y < 0 || width < 2 || height < 2
        || x + width > bitmap.width || y + height > bitmap.height
        || sourceSlices.some(value => value <= 0)
        || sourceSlices[0] + sourceSlices[2] >= height
        || sourceSlices[1] + sourceSlices[3] >= width) throw new Error('Invalid UI sprite crop');

    const canvas = document.createElement('canvas');
    canvas.width = Math.round(width / 2);
    canvas.height = Math.round(height / 2);
    const context = canvas.getContext('2d');
    context.imageSmoothingQuality = 'high';
    context.drawImage(bitmap, x, y, width, height, 0, 0, canvas.width, canvas.height);
    const slices = sourceSlices.map((size, index) => Math.round(size * (index % 2
      ? canvas.width / width
      : canvas.height / height))).join(' ');
    const sprite = await new Promise((resolve, reject) => canvas.toBlob(
      result => result ? resolve(result) : reject(new Error('UI sprite could not be encoded')),
      'image/webp',
      0.9,
    ));
    return { blob: sprite, slices };
  } finally {
    bitmap.close();
  }
}

export function createVoyageSkin(body) {
  let current, controller, urls = [];
  return async function apply(pack) {
    if (pack === current) return;
    current = pack;
    controller?.abort();
    urls.forEach(url => URL.revokeObjectURL(url));
    urls = [];
    delete body.dataset.voyageSkin;
    for (const name of spriteNames) {
      body.style.removeProperty('--voyage-' + name);
      body.style.removeProperty('--voyage-' + name + '-slices');
    }
    if (pack?.schemaVersion !== 1 || pack.state !== 'ready' || !Array.isArray(pack.assets)) return;
    const sprites = spriteNames.map(name => pack.assets.find(asset => asset.id === 'voyage-' + name));
    if (!sprites.every(asset => /^[a-f0-9]{24}$/.test(asset?.file?.id || ''))
        || !sprites[0].imageCropTopLeft || !sprites[1].imageCropTopLeft) return;

    controller = new AbortController();
    const { signal } = controller;
    try {
      const textures = await Promise.all(sprites.map(asset => loadSprite(asset, signal)));
      if (signal.aborted) return;
      urls = textures.map(texture => URL.createObjectURL(texture.blob));
      spriteNames.forEach((name, index) => {
        body.style.setProperty('--voyage-' + name, 'url("' + urls[index] + '")');
        if (textures[index].slices) body.style.setProperty('--voyage-' + name + '-slices', textures[index].slices);
      });
      body.dataset.voyageSkin = 'ready';
    } catch {
      // Decoration loads independently of the controls and comparison data.
    }
  };
}
