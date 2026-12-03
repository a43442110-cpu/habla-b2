# HABLA B2 🐾

DELE B2 스페인어 시험 공부를 위한 개인용 웹앱입니다.

## 실행 방법

PowerShell에서 이 폴더(`C:\dele b2`)로 이동한 뒤:

1. 처음 한 번만: `npm install` (필요한 부품 설치)
2. 실행할 때마다: `npm run dev`
3. 브라우저에서 http://localhost:5173 열기

종료하려면 PowerShell 창에서 `Ctrl + C`를 누르세요.

## 학습 데이터 고치기

문제 내용은 코드와 분리되어 `src/data` 폴더에 있습니다.

| 파일 | 내용 |
| --- | --- |
| `src/data/conversation.json` | 주제별 회화 질문 · 모범답안 · 번역 · 핵심 표현 |
| `src/data/sentences.json` | 문장 배열 게임 문장 (easy / medium / hard) |
| `src/data/grammar.json` | 문법 문제 (choice / blank / conjugation / correction) |
| `src/data/writing.json` | 작문: 시험 정보, Tarea 1·2 안내, 연습 문제·모범답안, 새 문제 생성용 상황 |
| `src/data/writing2a.json` · `writing2b.json` | 작문 추가 문제 20개 (Tarea 1 편지 10 · Tarea 2 리뷰·블로그·공지문 10) |
| `src/data/oralTasks1~3.json` | DELE 실전 회화 30개 (Prueba 4 Tarea 1 · Tarea 3 형식) |
| `src/data/patterns.json` | B2 문장 패턴 66개 (10개 분류). `match`에 적은 구절이 모범답안에서 자동으로 핑크색 강조돼요 |
| `src/data/writingRules.json` | 작문 자동 점검: 연결어 목록, 자주 틀리는 동사·악센트 단어 |
| `src/data/essays1~4.json` | 작문 심화 예시 24편(약 350단어). `[[표현]]`으로 감싼 부분이 보라색 형광펜으로 표시돼요 |
| `src/data/writingCriteria.json` | 7개 학습 기준과 자기 평가 체크 항목 |
| `src/data/vocab.json` | 단어 맞추기 문제(`items`)와 자주 나오는 연결어(`connectors`). 문장은 회화·작문 원문에서만 가져와요 |

- 모범답안에서 `**표현**`처럼 별표 두 개로 감싸면 굵게 강조됩니다.
- `writing.json`의 `"source": "material"`은 study-materials 교재 사진에서 확인한 내용, `"app"`은 앱에서 만든 내용입니다.

## 작문 첨삭

- **자동 점검**: 무료·오프라인 규칙 기반 점검 (자주 하는 실수만 찾음)
- **Claude 첨삭**: API 키 없이, 요청문을 복사해 Claude 채팅에 붙여넣고 답변(JSON)을 다시 붙여넣는 방식
- 문장 배열은 띄어쓰기 기준으로 단어 카드가 만들어집니다.

## 학습 기록

XP, 레벨, 푼 문제(단어 맞추기 포함), 오답노트(어휘 오답·저장한 연결어 포함)는 브라우저의 LocalStorage(`habla-b2-progress-v1`)에 저장됩니다.
작문 기록(임시 저장, 제출한 글, 첨삭, 자기 평가 체크, 작문 오류)은 `habla-b2-writing-v1`에 따로 저장됩니다.
표현 학습 기록(즐겨찾기, 학습 완료, 퀴즈 기록)은 `habla-b2-patterns-v1`에 따로 저장됩니다.

콘텐츠를 고친 뒤에는 `node scripts/validate-content.cjs "C:\dele b2"`로 단어 수·패턴·번역 누락을 검수할 수 있어요.
같은 브라우저에서 열면 기록이 유지되고, 다른 브라우저·기기와는 공유되지 않습니다.
다른 기기로 옮기려면 홈 → **기록 옮기기**에서 내보내기(파일·텍스트) → 다른 기기에서 불러오기를 하세요. 불러오기 직전 기록은 `habla-b2-before-restore`에 한 번 보관되어 되돌릴 수 있어요.

## 아이폰에서 열기

`아이폰으로-열기.md`를 따라 GitHub Pages에 올리면 `https://아이디.github.io/habla-b2/` 주소로 어디서나 열 수 있어요. Safari에서 **공유 → 홈 화면에 추가**를 하면 앱처럼 열려요.
`study-materials` 폴더(교재 자료)는 `.gitignore`로 업로드되지 않게 막혀 있어요.
