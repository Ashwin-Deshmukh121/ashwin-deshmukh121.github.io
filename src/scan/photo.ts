/**
 * Shrink a phone photo before sending it to be read: long side at most 2000 px,
 * re-encoded as JPEG. Also turns iPhone HEIC photos into JPEG, since the
 * browser decodes them for the canvas.
 */
export async function preparePhoto(file: File): Promise<{ mime: string; image: string }> {
  const bitmap = await createImageBitmap(file).catch(() => { throw new Error('Could not open that photo. Try taking it again.'); });
  const scale = Math.min(1, 2000 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('This browser cannot prepare photos.');
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>(res => canvas.toBlob(res, 'image/jpeg', 0.85));
  if (!blob) throw new Error('Could not prepare that photo.');
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return { mime: 'image/jpeg', image: btoa(binary) };
}
