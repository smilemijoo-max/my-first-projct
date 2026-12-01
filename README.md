# 라온·찬우 성장일기

두 아이의 하루, 아이가 한 말, 강점, 운동(수영·축구), 학업, 성장 사진, 작품을 기록하는 홈페이지예요. 컴퓨터와 휴대폰에서 모두 쓸 수 있어요.

- 기록은 **그 기기의 브라우저에만** 저장돼요. 서버로 보내지 않아요.
- 설정 → **백업 파일 저장**으로 가끔 백업해 두세요. 다른 기기에서는 **백업에서 불러오기**로 옮길 수 있어요.
- 첫 화면 사진은 설정 → **첫 화면 사진**에서 고를 수 있어요. 사진도 그 기기에만 저장돼요.

## 홈페이지 주소로 쓰기 (GitHub Pages)

1. 저장소 **Settings → Pages**로 가요.
2. **Source**: `Deploy from a branch`
3. **Branch**: `claude/gracious-galileo-7c5myu`, 폴더 `/docs` → **Save**
4. 1~2분 뒤 https://smilemijoo-max.github.io/my-first-projct/ 에서 열려요.

## 개발

```bash
npm install
npm run dev           # 개발 서버
npm run build:docs    # GitHub Pages용 docs/ 폴더 다시 만들기
npm run build:single  # 더블클릭으로 여는 한 파일짜리 버전 (dist-single/성장일기.html)
```

한 파일 버전에 첫 화면 사진을 넣으려면: `SINGLE=1 npx vite build && node scripts/single-file.mjs 사진.jpg`
