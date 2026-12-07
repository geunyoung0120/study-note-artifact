# study-note-artifact

Claude Code 스킬. 프로젝트·코드·과제·학문 주제를 완전 초보도 끝까지 이해하게 만드는 **문제 중심 공부 노트**를 claude.ai 아티팩트(HTML 파일 하나)로 만든다.

- **목차:** 그 학문 자체의 기초(개론 순서)를 필수 대단원으로, 나머지를 심화로 나눈다.
  - 필수 대단원은 쪽 수를 똑같이 맞춘다.
  - 내 생각과 견주는 대비 쪽은 관련 기초 바로 뒤에 둔다.
- **쪽 구성:** 쪽마다 설명 → 그림·사진·위젯 → 객관식 → 맨 끝 꺼내기(주관식) 1개 순서로 이어진다.
- **대단원:**
  - 첫 쪽에 핵심 질문과 '먼저 혼자 고민' 칸이 있다.
  - 끝에 객관식 대단원 평가와 대단원 정리가 있다.
- **화면 도구:**
  - 용어와 『책』·「글」 제목 위에 마우스를 올리면 툴팁이 뜬다.
  - 왼쪽 벽에는 목차 서랍이, 오른쪽 벽에는 그 쪽의 용어 서랍이 있다.
  - 설정에서 다크 배경을 켜거나 문제를 초기화할 수 있다.
- **문제 풀이:**
  - 문제마다 답 칸, 맞음/틀림 표시, 점수가 있다.
  - 옆 채팅 패널에서 내 Claude 계정으로 질문하거나 가볍게 채점받을 수 있다.
- **필기와 계산:**
  - 필기 도구: 형광펜, 밑줄, 포스트잇, 펜
  - 계산 문제가 있으면 공학 계산기가 들어간다.
- **시각 자료:** 실제 사진(Wikimedia Commons), SVG 도식, 직접 눌러 보는 인터랙티브 위젯

## 설치

```
git clone https://github.com/geunyoung0120/study-note-artifact ~/.claude/skills/study-note-artifact
```

Claude Code에서 "공부 자료 만들어줘", "공부 노트 html로", "이 코드 공부하게 문제 내줘" 같은 요청을 하면 이 스킬이 쓰인다.

## 필요한 것

- Python 3와 Pillow(`pip install pillow`): 사진 받기·줄이기
- Node.js: 검사 스크립트
- 위젯 클릭 시험(`scripts/test_note.py`): Playwright와 Google Chrome(준비 방법은 파일 머리말)
- 채팅·채점은 claude.ai 아티팩트로 게시했을 때만 동작한다.

## 파일

| 파일 | 역할 |
|---|---|
| `SKILL.md` | 스킬 지침(구조 잡기, 설명·그림·문제 쓰는 법, 검사, 게시) |
| `assets/template.html` | 노트 틀(CSS·JS: 문제, 채점, 채팅, 서랍, 설정) |
| `assets/visual-kit.css`, `assets/visual-kit.js` | 사진·위젯 공용 스타일과 함수 |
| `assets/widget-gallery.js` | 위젯 예시 모음 |
| `assets/calculator.*` | 공학 계산기 |
| `assets/notes.*` | 필기 도구 |
| `scripts/note_visual.py` | 사진·인물 카드·가로 배치 조각과 조립(`embed`) |
| `scripts/fig.py` | SVG 그림 도우미 |
| `scripts/fetch_images.py` | Wikimedia Commons 사진 받기·WebP 변환·출처 기록 |
| `scripts/bigblock.*` | 대단원 핵심 질문·대단원 정리 |
| `scripts/book_tips.py` | 『책』·「글」 제목 툴팁 |
| `scripts/check_note.js` | 게시 전 검사(문법, 툴팁, 풀이, 그림, 번호 순서 등) |
| `scripts/check_qrule.py` | 문제 형식 검사(쪽마다 꺼내기 1개, 나머지 객관식) |
| `scripts/test_note.py` | 크롬으로 위젯을 눌러 오류·빈 사진·가로 넘침 찾기 |
| `scripts/apply_features.py`, `scripts/mc.js`, `scripts/figmc.css` | 예전 노트에 그림·객관식 기능 넣기 |
