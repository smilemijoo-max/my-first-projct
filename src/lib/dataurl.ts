/** data: URL → Blob. fetch()를 쓰지 않아서 보안 규칙이 엄격한 곳에서도 작동한다. */
export function dataUrlToBlob(url: string): Blob {
  const [head, data = ''] = url.split(',');
  const mime = /data:([^;,]+)/.exec(head)?.[1] ?? 'application/octet-stream';
  if (!head.includes(';base64')) return new Blob([decodeURIComponent(data)], { type: mime });
  const bin = atob(data);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type: mime });
}
