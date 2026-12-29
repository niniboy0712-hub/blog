// 다크/라이트 모드 전환
// 저장된 선택이 없으면 OS 설정(prefers-color-scheme)을 따릅니다.

const STORAGE_KEY = 'theme';
const root = document.documentElement;
const media = window.matchMedia('(prefers-color-scheme: dark)');

function readSaved() {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return value === 'dark' || value === 'light' ? value : null;
  } catch {
    return null;
  }
}

function save(theme) {
  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    /* 저장 실패 시 현재 페이지에서만 적용 */
  }
}

function effectiveTheme() {
  return root.getAttribute('data-theme') || (media.matches ? 'dark' : 'light');
}

function syncButton(button) {
  const theme = effectiveTheme();
  root.setAttribute('data-theme-effective', theme);
  if (button) {
    button.setAttribute('aria-label', theme === 'dark' ? '라이트 모드로 전환' : '다크 모드로 전환');
  }
}

export function initTheme(button) {
  const saved = readSaved();
  if (saved) root.setAttribute('data-theme', saved);
  syncButton(button);

  button?.addEventListener('click', () => {
    const next = effectiveTheme() === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    save(next);
    syncButton(button);
  });

  // 사용자가 직접 고른 적이 없으면 OS 설정 변경을 따라감
  media.addEventListener('change', () => {
    if (!readSaved()) syncButton(button);
  });
}
