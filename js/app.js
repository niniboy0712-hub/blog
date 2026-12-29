// 블로그 진입점: 글 불러오기, 해시 라우팅, 화면 렌더링

import { markdownToHtml, escapeHtml } from './markdown.js';
import { parseFrontmatter } from './frontmatter.js';
import { initTheme } from './theme.js';
import { FRIENDS, friendSvg, iconSvg } from './icons.js';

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

// 오래된 글부터 차례로 캐릭터를 맡겨, 새 글이 늘어도 기존 글의 캐릭터가 바뀌지 않게 합니다.
function assignFriends(posts) {
  return posts.map((post, i) => ({
    ...post,
    friend: FRIENDS[(posts.length - 1 - i) % FRIENDS.length].id,
  }));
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
        const posts = results
          .filter((r) => r.status === 'fulfilled')
          .map((r) => r.value)
          .sort((a, b) => String(b.date).localeCompare(String(a.date)));
        return assignFriends(posts);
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

function postHref(post) {
  return `#/post/${encodeURIComponent(post.slug)}`;
}

function tagHref(tag) {
  return `#/tag/${encodeURIComponent(tag)}`;
}

function renderTags(tags) {
  if (!tags.length) return '';
  const items = tags
    .map((t) => `<li><a class="tag" href="${tagHref(t)}"><span>#${escapeHtml(t)}</span></a></li>`)
    .join('');
  return `<ul class="tags" aria-label="태그">${items}</ul>`;
}

function renderMeta(post) {
  const date = post.date
    ? `<span>${iconSvg('calendar')}<time datetime="${escapeHtml(post.date)}">${formatDate(post.date)}</time></span>`
    : '';
  return `<div class="post-meta">${date}<span>${iconSvg('book')}${readingMinutes(post.content)}분 읽기</span></div>`;
}

function setTitle(title) {
  document.title = title ? `${title} | ${SITE_TITLE}` : SITE_TITLE;
}

// ---------------------------------------------------------
// 화면
// ---------------------------------------------------------
function renderHero() {
  const friends = FRIENDS.map(
    (f) => `
      <button class="hero-friend" type="button" data-hello="${f.id}" aria-label="${f.name}에게 말 걸기">
        ${friendSvg(f.id)}
      </button>`
  ).join('');

  return `
    <section class="hero">
      <div class="hero-sky" aria-hidden="true">
        <i class="puff"></i><i class="puff"></i><i class="puff"></i>
        ${iconSvg('star', 'twinkle')}${iconSvg('star', 'twinkle')}${iconSvg('star', 'twinkle')}
      </div>
      <h1 class="hero-title">${SITE_TITLE}</h1>
      <p class="bubble" id="bubble" aria-live="polite">${FRIENDS[0].lines[0]}</p>
      <div class="hero-friends">${friends}</div>
      <svg class="hero-hills" viewBox="0 0 400 60" preserveAspectRatio="none" aria-hidden="true">
        <path class="fill-leaf" d="M0 60 L0 26 Q70 -4 150 22 Q230 46 300 18 Q350 0 400 20 L400 60Z"/>
        <path class="fill-sprout" d="M0 60 L0 42 Q90 18 200 36 Q310 54 400 34 L400 60Z"/>
      </svg>
    </section>`;
}

function renderTagFilter(posts) {
  const tags = [...new Set(posts.flatMap((p) => p.tags))];
  if (!tags.length) return '';
  return `<nav class="tag-filter" aria-label="태그로 보기">${renderTags(tags)}</nav>`;
}

function renderCard(post, isNewest) {
  return `
    <li class="card tone-${post.friend}">
      ${isNewest ? `<span class="new-sticker">${iconSvg('star')}새 글</span>` : ''}
      <div class="card-art">${friendSvg(post.friend)}</div>
      <div class="card-body">
        <h2 class="card-title"><a href="${postHref(post)}">${escapeHtml(post.title)}</a></h2>
        ${post.description ? `<p class="card-desc">${escapeHtml(post.description)}</p>` : ''}
        ${renderMeta(post)}
        ${renderTags(post.tags)}
      </div>
    </li>`;
}

function renderCards(posts, markNewest) {
  return `<ul class="cards">${posts.map((p, i) => renderCard(p, markNewest && i === 0)).join('')}</ul>`;
}

function renderStatus(friend, heading, body) {
  return `
    <div class="status">
      <div class="status-friend">${friendSvg(friend, { mouth: 'wobble', crying: true })}</div>
      <h1>${heading}</h1>
      ${body}
    </div>`;
}

async function showHome() {
  const posts = await loadAllPosts();
  setTitle('');
  main.innerHTML = `
    ${renderHero()}
    ${renderTagFilter(posts)}
    ${posts.length ? renderCards(posts, true) : renderStatus('bean', '아직 글이 없어요', '<p>posts 폴더에 글을 추가해 보세요.</p>')}`;
}

async function showTag(tag) {
  const posts = (await loadAllPosts()).filter((p) => p.tags.includes(tag));
  setTitle(`#${tag}`);
  if (!posts.length) {
    main.innerHTML = renderStatus('cloud', '이 태그의 글이 없어요', '<p><a href="#/">전체 글 보기</a></p>');
    return;
  }
  main.innerHTML = `
    <a class="back-link" href="#/">${iconSvg('back')}전체 글 보기</a>
    <header class="tag-heading">
      ${friendSvg(posts[0].friend)}
      <h1 class="bubble">#${escapeHtml(tag)} <small>글 ${posts.length}개</small></h1>
    </header>
    ${renderCards(posts, false)}`;
}

function renderPostNav(older, newer) {
  if (!older && !newer) return '';
  const link = (post, cls, label) =>
    post
      ? `<a class="${cls} tone-${post.friend}" href="${postHref(post)}">
          ${friendSvg(post.friend)}
          <span><small>${label}</small>${escapeHtml(post.title)}</span>
        </a>`
      : '';
  return `
    <nav class="post-nav" aria-label="이전/다음 글">
      ${link(older, 'prev', '이전 글')}${link(newer, 'next', '다음 글')}
    </nav>`;
}

async function showPost(slug) {
  const posts = await loadAllPosts();
  const index = posts.findIndex((p) => p.slug === slug);
  if (index === -1) return showNotFound();

  const post = posts[index];
  setTitle(post.title);
  main.innerHTML = `
    <div class="reading">
      <a class="back-link" href="#/">${iconSvg('back')}글 목록</a>
      <article class="sheet tone-${post.friend}">
        <div class="sheet-friend">${friendSvg(post.friend)}</div>
        <header class="post-header">
          <h1 class="post-title">${escapeHtml(post.title)}</h1>
          ${renderMeta(post)}
          ${renderTags(post.tags)}
        </header>
        <div class="prose">${markdownToHtml(post.content)}</div>
      </article>
      ${renderPostNav(posts[index + 1], posts[index - 1])}
    </div>`;
}

function showNotFound() {
  setTitle('페이지를 찾을 수 없음');
  main.innerHTML = renderStatus(
    'pudding',
    '길을 잃었나 봐요',
    '<p>찾는 페이지가 없어요. <a href="#/">글 목록으로 돌아가기</a></p>'
  );
}

function showError(err) {
  console.error(err);
  const hint =
    location.protocol === 'file:'
      ? '<p>파일을 직접 열면 글을 불러올 수 없습니다. 로컬 서버로 실행해 주세요.<br><code>node serve.mjs</code></p>'
      : '';
  main.innerHTML = renderStatus('rice', '글을 불러오지 못했어요', `<p>${escapeHtml(err.message)}</p>${hint}`);
}

// ---------------------------------------------------------
// 캐릭터 반응
// ---------------------------------------------------------
function sayHello(button) {
  const friend = FRIENDS.find((f) => f.id === button.dataset.hello);
  const count = Number(button.dataset.count || 0);
  button.dataset.count = count + 1;
  document.getElementById('bubble').textContent = friend.lines[count % friend.lines.length];

  // 연달아 눌러도 처음부터 다시 뛰도록 클래스를 떼었다 붙입니다.
  button.classList.remove('is-jumping');
  void button.offsetWidth;
  button.classList.add('is-jumping');
}

function decorateStatic() {
  document.querySelectorAll('[data-friend]').forEach((el) => {
    el.innerHTML = friendSvg(el.dataset.friend);
  });
  document.querySelectorAll('[data-icon]').forEach((el) => {
    el.innerHTML = iconSvg(el.dataset.icon);
  });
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

decorateStatic();
initTheme(document.querySelector('.theme-toggle'));
document.getElementById('year').textContent = new Date().getFullYear();
main.addEventListener('click', (event) => {
  const button = event.target.closest('[data-hello]');
  if (button) sayHello(button);
});
window.addEventListener('hashchange', route);
route();
