// 블로그 진입점: 글 불러오기, 해시 라우팅, 화면 렌더링

import { markdownToHtml, escapeHtml } from './markdown.js';
import { parseFrontmatter } from './frontmatter.js';
import { initTheme } from './theme.js';

const SITE_TITLE = '나의 블로그';
const POSTS_DIR = 'posts/';
const main = document.getElementById('main');

let postsPromise = null;

// ---------------------------------------------------------
// 데이터
// ---------------------------------------------------------
async function fetchText(url) {
  const res = await fetch(url, { cache: 'no-cache' });
  if (!res.ok) throw new Error(`${url} 를 불러오지 못했습니다 (${res.status})`);
  return res.text();
}

async function loadPost(file) {
  const slug = file.replace(/\.md$/i, '');
  const raw = await fetchText(POSTS_DIR + file);
  const { data, content } = parseFrontmatter(raw);
  const tags = Array.isArray(data.tags) ? data.tags : data.tags ? [data.tags] : [];
  return {
    slug,
    title: data.title || slug,
    date: data.date || '',
    description: data.description || '',
    tags,
    content,
  };
}

function loadAllPosts() {
  if (!postsPromise) {
    postsPromise = fetchText(POSTS_DIR + 'index.json')
      .then((text) => JSON.parse(text))
      .then((files) => Promise.allSettled(files.map(loadPost)))
      .then((results) => {
        results
          .filter((r) => r.status === 'rejected')
          .forEach((r) => console.warn(r.reason));
        return results
          .filter((r) => r.status === 'fulfilled')
          .map((r) => r.value)
          .sort((a, b) => String(b.date).localeCompare(String(a.date)));
      })
      .catch((err) => {
        postsPromise = null; // 다음 이동 때 다시 시도
        throw err;
      });
  }
  return postsPromise;
}

// ---------------------------------------------------------
// 형식 도우미
// ---------------------------------------------------------
function formatDate(value) {
  const d = new Date(`${value}T00:00:00`);
  if (Number.isNaN(d.getTime())) return escapeHtml(value);
  return d.toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' });
}

function readingMinutes(text) {
  // 한글 기준 분당 약 500자
  const chars = text.replace(/```[\s\S]*?```/g, '').replace(/\s+/g, '').length;
  return Math.max(1, Math.round(chars / 500));
}

function tagHref(tag) {
  return `#/tag/${encodeURIComponent(tag)}`;
}

function renderTags(tags) {
  if (!tags.length) return '';
  const items = tags
    .map((t) => `<li><a class="tag" href="${tagHref(t)}">#${escapeHtml(t)}</a></li>`)
    .join('');
  return `<ul class="tags" aria-label="태그">${items}</ul>`;
}

function renderMeta(post) {
  const date = post.date
    ? `<time datetime="${escapeHtml(post.date)}">${formatDate(post.date)}</time>`
    : '';
  return `<div class="post-meta">${date}<span>${readingMinutes(post.content)}분 읽기</span></div>`;
}

function setTitle(title) {
  document.title = title ? `${title} | ${SITE_TITLE}` : SITE_TITLE;
}

// ---------------------------------------------------------
// 화면
// ---------------------------------------------------------
function renderList(posts, heading, sub) {
  if (!posts.length) {
    main.innerHTML = `<div class="status"><h1>글이 없습니다</h1><p>posts 폴더에 글을 추가해 보세요.</p></div>`;
    return;
  }

  const items = posts
    .map(
      (p) => `
      <li class="post-item">
        <h2 class="post-item-title"><a href="#/post/${encodeURIComponent(p.slug)}">${escapeHtml(p.title)}</a></h2>
        ${p.description ? `<p class="post-item-desc">${escapeHtml(p.description)}</p>` : ''}
        ${renderMeta(p)}
        ${p.tags.length ? `<div class="post-item-tags">${renderTags(p.tags)}</div>` : ''}
      </li>`
    )
    .join('');

  main.innerHTML = `
    <h1 class="page-heading">${heading}</h1>
    <p class="page-sub">${sub}</p>
    <ul class="post-list">${items}</ul>`;
}

async function showHome() {
  const posts = await loadAllPosts();
  setTitle('');
  renderList(posts, '글 목록', `전체 ${posts.length}개의 글`);
}

async function showTag(tag) {
  const posts = (await loadAllPosts()).filter((p) => p.tags.includes(tag));
  setTitle(`#${tag}`);
  renderList(
    posts,
    `#${escapeHtml(tag)}`,
    `${posts.length}개의 글 · <a href="#/">전체 글 보기</a>`
  );
}

async function showPost(slug) {
  const posts = await loadAllPosts();
  const index = posts.findIndex((p) => p.slug === slug);
  if (index === -1) return showNotFound();

  const post = posts[index];
  const newer = posts[index - 1];
  const older = posts[index + 1];

  const nav =
    newer || older
      ? `<nav class="post-nav" aria-label="이전/다음 글">
          ${older ? `<a class="prev" href="#/post/${encodeURIComponent(older.slug)}"><small>← 이전 글</small>${escapeHtml(older.title)}</a>` : ''}
          ${newer ? `<a class="next" href="#/post/${encodeURIComponent(newer.slug)}"><small>다음 글 →</small>${escapeHtml(newer.title)}</a>` : ''}
        </nav>`
      : '';

  setTitle(post.title);
  main.innerHTML = `
    <article>
      <a class="back-link" href="#/">← 글 목록</a>
      <header class="post-header">
        <h1 class="post-title">${escapeHtml(post.title)}</h1>
        ${renderMeta(post)}
        ${renderTags(post.tags)}
      </header>
      <div class="prose">${markdownToHtml(post.content)}</div>
      ${nav}
    </article>`;
}

function showNotFound() {
  setTitle('페이지를 찾을 수 없음');
  main.innerHTML = `
    <div class="status">
      <h1>페이지를 찾을 수 없습니다</h1>
      <p><a href="#/">글 목록으로 돌아가기</a></p>
    </div>`;
}

function showError(err) {
  console.error(err);
  const hint =
    location.protocol === 'file:'
      ? '<p>파일을 직접 열면 글을 불러올 수 없습니다. 로컬 서버로 실행해 주세요.<br><code>node serve.mjs</code></p>'
      : '';
  main.innerHTML = `
    <div class="status">
      <h1>글을 불러오지 못했습니다</h1>
      <p>${escapeHtml(err.message)}</p>
      ${hint}
    </div>`;
}

// ---------------------------------------------------------
// 라우팅
// ---------------------------------------------------------
async function route() {
  const hash = location.hash.replace(/^#\/?/, '');
  const [section, ...rest] = hash.split('/');
  const param = decodeURIComponent(rest.join('/'));

  // 글 안의 제목 앵커(#제목)는 라우팅 대상이 아님
  if (location.hash && !location.hash.startsWith('#/')) {
    const target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (target) target.scrollIntoView();
    else location.replace('#/'); // 새로고침 등으로 대상이 없으면 목록으로
    return;
  }

  try {
    if (!section) await showHome();
    else if (section === 'post' && param) await showPost(param);
    else if (section === 'tag' && param) await showTag(param);
    else showNotFound();
  } catch (err) {
    showError(err);
  }

  window.scrollTo(0, 0);
}

initTheme(document.querySelector('.theme-toggle'));
document.getElementById('year').textContent = new Date().getFullYear();
window.addEventListener('hashchange', route);
route();
