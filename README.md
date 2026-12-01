# 라온·찬우 성장일기

두 아이의 하루, 아이가 한 말, 강점, 운동(수영·축구), 학업, 성장 사진, 작품을 기록하는 웹앱이에요. 휴대폰과 노트북에서 모두 볼 수 있어요.

- 기록은 **이 기기의 브라우저(IndexedDB)에만** 저장돼요. 서버로 보내지 않아요.
- 설정 → **백업 파일 저장**으로 가끔 백업해 두세요. 다른 기기에서는 **백업에서 불러오기**로 옮길 수 있어요.
- 휴대폰 홈 화면에 추가하면 앱처럼 쓸 수 있어요 (PWA).

## 개발

```bash
npm install
npm run dev      # 개발 서버
npm run build    # 배포용 빌드 (dist/)
```

GitHub Actions(`.github/workflows/deploy.yml`)가 GitHub Pages에 자동으로 배포해요.
