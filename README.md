# AI 명리사 (Claude 기반 사주 종합 감정)

Google AI Studio에서 만든 "통합 명리 운세 분석기"를 Claude API 기반으로 다시 만든 프로그램입니다. (예전 이름: 통합 명리 운세 분석기, 사주대백과)
사주명리 · 수리성명학 · 손금 · 관상 · MBTI를 엮어 종합 감정서를 만듭니다.

## 실행

1. `.env.example`을 복사해 `.env`를 만들고 `ANTHROPIC_API_KEY`를 넣습니다.
2. 처음 한 번만: `npm install`
3. `npm run dev` → 브라우저에서 http://localhost:3100

## Vercel 배포

- `api/index.ts`가 Express 앱(`server/app.ts`)을 Vercel 함수로 띄우고, 화면은 `dist`에서 정적으로 나갑니다.
- 환경변수 (Vercel 프로젝트 Settings → Environment Variables):
  - `ANTHROPIC_API_KEY` — 필수
  - `ACCESS_CODE` — 분석할 때 입력해야 하는 접근 코드. 비워 두면 누구나 분석할 수 있으니 꼭 넣으세요.
  - `BLOB_READ_WRITE_TOKEN` — 공유 링크 저장용 Blob 스토어 연결 시 자동 생성
  - `CLAUDE_MODEL` — 선택
- Hobby 플랜 함수 최대 실행 시간은 300초입니다. 분석이 보통 4분 안팎이라 길게 쓰이면 끊길 수 있습니다.

## 원본과 달라진 점

| 항목 | 원본 (AI Studio) | 이번 버전 |
|---|---|---|
| 사주 네 기둥 | AI가 간지를 추측 (틀릴 수 있음) | 만세력 라이브러리로 정확히 계산 (절기, 음력·윤달, 서머타임, 서울 진태양시 반영) |
| 십성·지장간·12운성·대운 | 없음 | 코드로 계산해 표시하고 AI 해석의 근거로 전달 |
| 오행 비율 | AI가 임의로 매김 | 여덟 글자 수 기준으로 계산 |
| AI 엔진 | ChatGPT(손금·관상) → Gemini(사주) → 구형 Claude 예비 | Claude 한 번 호출 (사진 판독 + 종합 통변, JSON 형식 보장) |
| 진행 표시 | 없음 ("약 10초") | 작성 중인 글자 수를 실시간 표시 |
| 이론 체계(적천수 등 6개) | 서버에서 받고도 저장을 안 해 기본 문구만 보임 | 실제 해석이 표시·저장됨 |
| 손금·관상 선택 항목 | 화면에 안 보이는 고정값 | 사진 + 자유 메모 |

## 파일 구성

- `server/manse.ts` — 만세력 계산 (`npm run test:manse`로 확인)
- `server/claude.ts` — Claude 프롬프트와 응답 형식
- `server/app.ts` — API (분석, 공유 링크, 접근 코드)
- `server/index.ts` — 내 컴퓨터 실행용 서버
- `api/index.ts` — Vercel 함수 진입점
- `src/` — 화면 (React + Tailwind)

## 참고

- 모델은 `.env`의 `CLAUDE_MODEL`로 바꿀 수 있습니다 (기본 `claude-opus-5-5`). 한 번 분석에 약 2~5분, 대략 수백 원~1천 원대 API 비용이 듭니다.
- 공유 링크는 Vercel에서는 비공개 Blob 스토어에, 내 컴퓨터에서는 `data/shares/`에 저장됩니다.
- 오락과 자기성찰을 위한 참고 자료입니다.
