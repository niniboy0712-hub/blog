# CLAUDE.md

이 파일은 이 저장소에서 작업하는 Claude Code에게 프로젝트 맥락과 규칙을 알려줍니다.

## 프로젝트 개요

마크다운(`.md`) 파일로 작성한 글을 읽어 블로그 웹사이트로 보여주는 정적 사이트입니다.

- **기술 스택**: 순수 HTML, CSS, JavaScript(ES Modules)만 사용합니다.
- **금지**: React, Vue, Svelte 같은 프레임워크, Tailwind/Bootstrap 같은 CSS 프레임워크, npm 빌드 도구(Webpack, Vite 등)를 쓰지 않습니다. 새 의존성이 꼭 필요해 보이면 추가하기 전에 먼저 물어봅니다.
- **목표**: 말랑하고 귀여우면서도 읽기 좋은 디자인, 다크 모드 지원, 모바일 대응.

## 폴더 구조

```
blog/
├── index.html          # 단일 진입점 (SPA, 해시 라우팅)
├── css/
│   └── style.css       # 전체 스타일 (CSS 변수로 테마 관리)
├── js/
│   ├── app.js          # 진입점: 라우팅, 화면 렌더링
│   ├── markdown.js     # 마크다운 → HTML 변환기 (직접 구현)
│   ├── frontmatter.js  # 글 상단 메타데이터 파싱
│   ├── icons.js        # 캐릭터(말랑이들)와 아이콘 SVG
│   └── theme.js        # 다크/라이트 모드 전환
├── assets/
│   └── favicon.svg     # 브라우저 탭 아이콘
├── posts/
│   ├── index.json      # 글 목록 (파일명 목록)
│   └── *.md            # 블로그 글
├── .nojekyll           # GitHub Pages가 .md를 변환하지 않게 함 (삭제 금지)
└── serve.mjs           # 로컬 확인용 정적 서버 (Node, 의존성 없음, 배포 불필요)
```

구조를 바꿀 때는 이 섹션도 함께 갱신합니다.

## 글 작성 규칙

각 글은 `posts/` 아래의 `.md` 파일이며 맨 위에 frontmatter를 둡니다.

```markdown
---
title: 첫 번째 글
date: 2026-12-02
description: 목록에 보일 한 줄 요약
tags: [일상, 개발]
---

본문은 여기서부터 시작합니다.
```

- 파일명은 URL slug가 됩니다: `posts/hello-world.md` → `#/post/hello-world`
- 브라우저는 폴더 목록을 읽을 수 없으므로 새 글을 추가하면 **`posts/index.json`에 파일명을 반드시 추가**합니다.
- 목록은 `date` 기준 최신순으로 정렬합니다.

## 동작 방식

- **라우팅**: 해시 기반(`#/`, `#/post/<slug>`, `#/tag/<tag>`). 어떤 정적 호스팅(GitHub Pages 등)에서도 서버 설정 없이 동작해야 합니다.
- **데이터 로딩**: `fetch()`로 `posts/index.json`과 각 `.md` 파일을 불러옵니다.
- **마크다운 변환**: `js/markdown.js`에서 직접 구현합니다. 최소 지원 범위:
  - 제목(`#`~`######`), 문단, 줄바꿈
  - 굵게, 기울임, 취소선, 인라인 코드
  - 링크, 이미지
  - 순서 있는/없는 목록 (중첩 포함)
  - 인용문, 수평선
  - 코드 블록(```lang) — `class="language-xxx"` 부여
  - 표
- **보안**: 마크다운 원문의 HTML은 이스케이프한 뒤 변환합니다. `javascript:` 링크는 허용하지 않습니다. 사용자 입력을 `innerHTML`에 넣기 전에 항상 이스케이프합니다.

## 디자인 원칙

### 분위기와 캐릭터
- 파스텔 색, 두꺼운 밤색 테두리, 둥근 모서리, 통통 튀는 움직임이 기본입니다. 배경은 깅엄 체크입니다.
- 캐릭터는 직접 만든 오리지널 4종입니다: 푸딩이, 뭉게(구름), 주먹이(주먹밥), 새싹콩. **기존 작품의 캐릭터(치이카와 등)를 그리거나 이미지를 가져오지 않습니다.**
- 글마다 캐릭터가 하나씩 자동 배정되고(오래된 글부터 차례로), 카드와 글 화면의 대표색(`--tone`)도 따라갑니다.
- 파스텔 색 위의 글자는 테마와 관계없이 `--ink`를 씁니다.
- 움직임은 `prefers-reduced-motion` 설정 시 모두 멈춥니다.

### 가독성
- 본문 최대 너비 약 `680px`(한 줄 35~40자 내외), 가운데 정렬
- 본문 글자 크기 `17px`~`18px`, 줄 간격 `1.75`
- 문단 간격을 넉넉하게, 제목 위 여백은 아래 여백보다 크게
- 한글 글꼴(Google Fonts): 제목·버튼은 주아(`--font-title`), 본문은 고운돋움(`--font-body`). 불러오지 못하면 시스템 글꼴로 표시
- 코드: `ui-monospace, "SF Mono", Consolas, monospace`
- 장식은 글 바깥(언덕, 카드, 종이 테두리)에 두고, 본문 안은 차분하게 유지

### 다크 모드
- 모든 색은 `:root`의 CSS 변수로 정의하고, 하드코딩된 색을 쓰지 않습니다.
- 기본값은 OS 설정(`prefers-color-scheme`)을 따릅니다.
- 헤더의 토글 버튼으로 수동 전환하며, 선택은 `localStorage`에 저장합니다 (`<html data-theme="dark|light">`).
- 페이지 로드 시 깜빡임을 막기 위해 테마 적용 스크립트는 `<head>` 안에 인라인으로 둡니다.
- `localStorage` 접근은 `try/catch`로 감쌉니다 (사생활 보호 모드 대비).
- 다크 모드는 순수 검정(`#000`) 대신 보랏빛 밤하늘 색(`#23213a`)을 사용하고, 대비는 WCAG AA(4.5:1) 이상을 유지합니다.

### 모바일
- 모바일 우선(mobile-first)으로 작성하고 넓은 화면은 `min-width` 미디어 쿼리로 확장합니다.
- 좌우 여백 최소 `16px`, 가로 스크롤이 생기지 않아야 합니다.
- 코드 블록과 표는 해당 요소 안에서만 가로 스크롤(`overflow-x: auto`)합니다.
- 이미지는 `max-width: 100%; height: auto;`
- 터치 대상(버튼, 링크)은 최소 `44px` 높이
- `<meta name="viewport" content="width=device-width, initial-scale=1">` 필수

## 코딩 컨벤션

- JavaScript: ES Modules(`<script type="module">`), `const`/`let`, 세미콜론 사용, 2칸 들여쓰기
- 함수는 작고 한 가지 일만 하도록 나눕니다.
- 전역 변수를 만들지 않습니다.
- CSS: 클래스 이름은 소문자-하이픈(`post-list`, `post-meta`), 색·간격·글꼴은 변수로 관리
- HTML: 시맨틱 태그 사용(`header`, `main`, `article`, `nav`, `footer`, `time`)
- 접근성: 이미지 `alt`, 버튼 `aria-label`, 키보드 포커스 표시(`:focus-visible`) 유지
- 주석과 UI 문구는 한국어로 작성합니다.

## 로컬 실행

`fetch()`는 `file://`에서 막히므로 로컬 서버로 실행합니다. 이 PC에는 Python이 없고 Node가 있으므로 `serve.mjs`를 사용합니다.

```powershell
node serve.mjs
```

(Python이 있다면 `python -m http.server 8000`도 됩니다.)

그다음 브라우저에서 `http://localhost:8000` 을 엽니다.

## 배포

GitHub Pages로 배포합니다. `main` 브랜치에 푸시하면 자동으로 반영됩니다.

- 주소: https://niniboy0712-hub.github.io/blog/
- 하위 경로(`/blog/`)에서 동작하므로 파일 경로는 `/`로 시작하지 않는 상대 경로로 씁니다.

## 작업 시 확인 사항

변경 후에는 다음을 확인합니다.

1. 목록 페이지와 글 상세 페이지가 정상적으로 렌더링되는지
2. 라이트/다크 모드 양쪽에서 색과 대비가 괜찮은지
3. 모바일 너비(375px)에서 가로 스크롤 없이 읽기 편한지
4. 브라우저 콘솔에 오류가 없는지
