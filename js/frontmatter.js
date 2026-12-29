// 글 맨 위의 frontmatter(--- 로 감싼 부분)를 읽습니다.
// 지원 형식: key: value, key: [a, b], 따옴표로 감싼 문자열

function parseValue(raw) {
  const value = raw.trim();
  if (value.startsWith('[') && value.endsWith(']')) {
    return value
      .slice(1, -1)
      .split(',')
      .map((v) => unquote(v.trim()))
      .filter(Boolean);
  }
  return unquote(value);
}

function unquote(value) {
  if (/^(['"]).*\1$/.test(value)) return value.slice(1, -1);
  return value;
}

export function parseFrontmatter(text) {
  const source = text.replace(/^﻿/, '').replace(/\r\n?/g, '\n');
  const match = source.match(/^---\n([\s\S]*?)\n---\n?/);
  if (!match) return { data: {}, content: source };

  const data = {};
  for (const line of match[1].split('\n')) {
    const idx = line.indexOf(':');
    if (idx === -1) continue;
    const key = line.slice(0, idx).trim();
    if (key) data[key] = parseValue(line.slice(idx + 1));
  }

  return { data, content: source.slice(match[0].length) };
}
