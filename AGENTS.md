# 투게더 테이블(together-table) 작업 안내 — Claude / Codex(GPT) 공통

이 폴더에서 작업하는 AI는 시작할 때 아래 순서로 읽는다.

1. **`인수인계.md`**: 지금 상태, 구조, 확인 못 한 것, 다음 계획, 작업 기록.
2. **`03_공통구조_기획서.md`**와 **`기획/`**: 무엇을 왜 만드는지. 직업 자료·작업 1~4는 `기획/I_Claude_던전월드_시트와_GM검수.md`.
3. 필요할 때만 `README.md`(사용자 설명), `기획/참고_*`(룰 원문 요약)를 읽는다.

## 규칙

- **사용자 데이터는 읽기만 한다.**
  - Lumiverse DB(`D:\AI\Lumiverse\data\lumiverse.db`)
  - 모임 파일(`D:\AI\Lumiverse\data\users\<id>\extensions\together_table\tables\<chatId>.json`)
  - 설치본(`D:\AI\Lumiverse\data\extensions\together_table`)
  - 고칠 일이 있으면 사용자 요청을 받고 `D:\AI\Lumiverse_setting\백업\YYYY-MM-DD_together-table\`에 백업한 뒤에 한다.
- **실제 모델 호출(유료) 시험은 사용자 승인 뒤에만** 한다. 평소 시험은 가짜 호스트로 한다.
- **커밋·푸시는 사용자가 말할 때만** 한다. 저장소는 `https://github.com/Ttealo/Together-Table`(main). 앱에는 사용자가 확장 패널에서 업데이트해야 반영된다.
- `.env`·API 키·`owner.credentials`·로그인 정보 파일은 열지 않는다.
- 소스는 루트의 `*.js`만 고친다. `dist/`는 `npm run build`로 만든다(직접 고치지 않는다).
- 버전을 올리면 `package.json`·`spindle.json`·`README.md` 첫 줄을 같이 올린다.
- 화면을 바꾸면 jsdom 시험과 별도로 `test/preview.html`을 실제 브라우저에서 확인한다.
- **작업이 끝나면 `인수인계.md` 끝의 「작업 기록」에 날짜·작성자(Claude|Codex)를 붙여 추가**하고 「현재 상태」를 사실에 맞게 고친다. 다른 작업자가 쓴 기록은 사용자 확인 없이 지우지 않는다. 상대가 만든 파일을 고쳤으면 무엇을 왜 바꿨는지 남긴다.
- 사용자에게는 한국어로 답한다.

## 명령

```
npm test        # 빌드 + 전체 시험(jsdom 필요: NODE_PATH에 Lumiverse frontend의 node_modules)
npm run build   # 루트 모듈 → dist/backend.js·dist/frontend.js
python -m http.server 5181 --bind 127.0.0.1   # → http://127.0.0.1:5181/test/preview.html (가짜 모델 화면 미리보기)
```

- 이 PC에서 jsdom: `NODE_PATH='D:\AI\Lumiverse\frontend\node_modules'`.
- 저장소 소유자가 다른 계정(CodexSandboxOffline)이라 git이 "dubious ownership"으로 멈추면 전역 설정을 바꾸지 말고 `git -c safe.directory='*' …`로 실행한다.
