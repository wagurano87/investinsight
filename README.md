# InvestInsight

기술주 투자 분석 서비스 (Next.js + OpenDART + Gemini)

## 기능
- `corp.xml` 기반 회사명 검색 및 `corp_code` 조회
- OpenDART 실데이터(연결재무 우선) 기반 5개년 지표 시각화
- Gemini(`gemini-2.5-flash`) 쉬운 해설 및 10점 만점 점수 카드

## 환경 변수
`.env.local` 파일 생성:

```bash
OPENDART_API_KEY=...
GEMINI_API_KEY=...
```

Vercel 배포 시 같은 키를 Project Environment Variables에 등록하세요.

## 실행
```bash
npm install
npm run dev
```

## 참고
- 데모 데이터는 사용하지 않으며, OpenDART 실시간 응답을 사용합니다.
- OpenDART 응답에 PER/PBR 계정이 없으면 일부 값은 제한적으로 계산됩니다.
