/**
 * 파일을 사용자에게 건넨다.
 * 1) 컴퓨터 크롬·엣지: '다른 이름으로 저장' 창
 * 2) 휴대폰: 공유 시트 (카카오톡, 파일 저장, 드라이브 등)
 * 3) 그 밖: 바로 내려받기 (한글 이름이 무시되는 브라우저가 있어 영문 이름)
 * 반환: 'saved' | 'cancelled'
 */
export async function saveFile(blob: Blob, opts: { name: string; asciiName: string; description: string; ext: string; mime: string; shareText?: string }) {
  const mobile = /Android|iPhone|iPad/i.test(navigator.userAgent);
  const picker = (window as { showSaveFilePicker?: (o: object) => Promise<FileSystemFileHandle> }).showSaveFilePicker;
  if (picker && !mobile) {
    try {
      const handle = await picker({ suggestedName: opts.name, types: [{ description: opts.description, accept: { [opts.mime]: [opts.ext] } }] });
      const w = await handle.createWritable();
      await w.write(blob);
      await w.close();
      return 'saved' as const;
    } catch (err) {
      if ((err as DOMException).name === 'AbortError') return 'cancelled' as const;
    }
  }
  const file = new File([blob], opts.name, { type: opts.mime });
  if (mobile && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: opts.name, text: opts.shareText });
      return 'saved' as const;
    } catch (err) {
      if ((err as DOMException).name === 'AbortError') return 'cancelled' as const;
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = opts.asciiName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 3000);
  return 'saved' as const;
}
