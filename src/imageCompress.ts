export async function compressImageToTargetKB(
  file: File,
  options?: {
    minKB?: number;
    maxKB?: number;
    maxDimension?: number;
  }
): Promise<{ dataUrl: string; sizeKB: number }> {
  const minKB = options?.minKB ?? 100;
  const maxKB = options?.maxKB ?? 200;
  const maxDimension = options?.maxDimension ?? 1280;

  const dataUrlFromFile = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('ছবি পড়া যায়নি'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('ছবি লোড হয়নি'));
    el.src = dataUrlFromFile;
  });

  const approxSizeKB = (base64Url: string) => {
    const base64 = base64Url.split(',')[1] || '';
    const bytes = Math.round((base64.length * 3) / 4);
    return Math.round(bytes / 1024);
  };

  let width = img.width;
  let height = img.height;

  if (width > maxDimension || height > maxDimension) {
    if (width >= height) {
      height = Math.round((height * maxDimension) / width);
      width = maxDimension;
    } else {
      width = Math.round((width * maxDimension) / height);
      height = maxDimension;
    }
  }

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return { dataUrl: dataUrlFromFile, sizeKB: approxSizeKB(dataUrlFromFile) };
  }

  const renderAt = (w: number, h: number, quality: number) => {
    canvas.width = w;
    canvas.height = h;
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
    return canvas.toDataURL('image/jpeg', quality);
  };

  let bestUrl = renderAt(width, height, 0.72);
  let bestKB = approxSizeKB(bestUrl);

  let pass = 0;
  while (bestKB > maxKB && pass < 12) {
    pass += 1;
    let low = 0.25;
    let high = 0.85;
    let candidate = bestUrl;

    for (let i = 0; i < 6; i += 1) {
      const mid = (low + high) / 2;
      const out = renderAt(width, height, mid);
      const kb = approxSizeKB(out);
      candidate = out;
      if (kb > maxKB) {
        high = mid;
      } else {
        low = mid;
      }
    }

    bestUrl = candidate;
    bestKB = approxSizeKB(bestUrl);

    if (bestKB > maxKB) {
      width = Math.round(width * 0.82);
      height = Math.round(height * 0.82);
      if (width < 480 || height < 480) break;
    }
  }

  if (bestKB < minKB && img.width >= 600) {
    const targetW = Math.min(img.width, 1280);
    const targetH = Math.min(img.height, Math.round((img.height * targetW) / img.width));
    const higher = renderAt(targetW, targetH, 0.88);
    const higherKB = approxSizeKB(higher);
    if (higherKB <= maxKB) {
      bestUrl = higher;
      bestKB = higherKB;
    }
  }

  return { dataUrl: bestUrl, sizeKB: bestKB };
}
