async function compressScreenshotBlob(sourceBlob) {
  const bitmap = await createImageBitmap(sourceBlob);
  try {
    const targetBytes = 50_000;
    let scale = Math.min(1, 1280 / bitmap.width, 900 / bitmap.height);
    let smallestBlob = sourceBlob;

    while (true) {
      const width = Math.max(1, Math.round(bitmap.width * scale));
      const height = Math.max(1, Math.round(bitmap.height * scale));
      const canvas = new OffscreenCanvas(width, height);
      const context = canvas.getContext("2d", { alpha: false });
      if (!context) throw new Error("Could not prepare the screenshot image.");
      context.drawImage(bitmap, 0, 0, width, height);

      for (const quality of [0.52, 0.44, 0.36, 0.3, 0.24, 0.18]) {
        const compressed = await canvas.convertToBlob({ type: "image/jpeg", quality });
        if (compressed.size < smallestBlob.size) smallestBlob = compressed;
        if (compressed.size <= targetBytes) return compressed;
      }

      if (Math.max(width, height) <= 320) return smallestBlob;
      scale *= 0.82;
    }
  } finally {
    bitmap.close();
  }
}
