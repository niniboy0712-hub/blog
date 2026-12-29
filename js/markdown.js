// 마크다운 → HTML 변환기 (외부 라이브러리 없이 직접 구현)
// 원문의 HTML은 모두 이스케이프한 뒤 변환합니다.

const ESCAPE_MAP = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

export function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, (ch) => ESCAPE_MAP[ch]);
}

// 허용하지 않는 프로토콜(javascript:, data: 등)은 막습니다.
function safeUrl(url) {
  const trimmed = url.trim();
  if (/^(https?:|mailto:|#|\/|\.{0,2}\/)/i.test(trimmed)) return trimmed;
  if (!/^[a-z][a-z0-9+.-]*:/i.test(trimmed)) return trimmed; // 상대 경로
  return '#';
}

export function slugify(text) {
  return text
    .toLowerCase()
    .replace(/<[^>]+>/g, '')
    .replace(/&[a-z0-9#]+;/g, '')
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .trim()
    .replace(/\s+/g, '-');
}

// ---------------------------------------------------------
// 인라인 요소
// ---------------------------------------------------------
function renderInline(text) {
  const stash = [];
  const keep = (html) => `\u0000${stash.push(html) - 1}\u0000`;

  // 백슬래시 이스케이프 (\* 등)
  let out = text.replace(/\\([\\`*_{}\[\]()#+\-.!~|>])/g, (_, ch) => keep(escapeHtml(ch)));

  // 인라인 코드는 다른 규칙보다 먼저 보호
  out = out.replace(/(`+)([\s\S]*?[^`])\1(?!`)/g, (_, __, code) =>
    keep(`<code>${escapeHtml(code.trim())}</code>`)
  );

  out = escapeHtml(out);

  // 이미지 ![alt](src "title")
  out = out.replace(/!\[([^\]]*)\]\(\s*([^)\s]+)(?:\s+&quot;([^)]*?)&quot;)?\s*\)/g, (_, alt, src, title) => {
    const t = title ? ` title="${title}"` : '';
    return keep(`<img src="${safeUrl(src)}" alt="${alt}" loading="lazy"${t}>`);
  });

  // 링크 [text](href "title")
  out = out.replace(/\[([^\]]+)\]\(\s*([^)\s]+)(?:\s+&quot;([^)]*?)&quot;)?\s*\)/g, (_, label, href, title) => {
    const url = safeUrl(href);
    const t = title ? ` title="${title}"` : '';
    const external = /^https?:/i.test(url) ? ' target="_blank" rel="noopener noreferrer"' : '';
    // 주소 속 _ 나 * 가 강조 문법으로 바뀌지 않도록 태그 부분만 보호
    return keep(`<a href="${url}"${t}${external}>`) + label + keep('</a>');
  });

  // 자동 링크 <https://...>
  out = out.replace(/&lt;(https?:\/\/[^\s&]+)&gt;/g, (_, url) =>
    keep(`<a href="${url}" target="_blank" rel="noopener noreferrer">${url}</a>`)
  );

  // 굵게, 기울임, 취소선
  out = out
    .replace(/(\*\*|__)(?=\S)([\s\S]*?\S)\1/g, '<strong>$2</strong>')
    .replace(/(^|[^\w*])\*(?=\S)([\s\S]*?\S)\*(?!\*)/g, '$1<em>$2</em>')
    .replace(/(^|[^\w])_(?=\S)([\s\S]*?\S)_(?!\w)/g, '$1<em>$2</em>')
    .replace(/~~(?=\S)([\s\S]*?\S)~~/g, '<del>$1</del>');

  // 줄바꿈: 줄 끝 공백 2개 또는 백슬래시
  out = out.replace(/( {2,}|\\)\n/g, '<br>\n');

  return out.replace(/\u0000(\d+)\u0000/g, (_, i) => stash[Number(i)]);
}

// ---------------------------------------------------------
// 블록 요소 판별
// ---------------------------------------------------------
const RE = {
  fence: /^ {0,3}(```|~~~)\s*([\w+-]*)\s*$/,
  heading: /^ {0,3}(#{1,6})\s+(.*?)\s*#*\s*$/,
  hr: /^ {0,3}([-*_])(\s*\1){2,}\s*$/,
  quote: /^ {0,3}>\s?/,
  list: /^(\s*)([-*+]|\d+[.)])\s+(.*)$/,
  tableSep: /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/,
  blank: /^\s*$/,
};

function isTableStart(lines, i) {
  return lines[i].includes('|') && i + 1 < lines.length && RE.tableSep.test(lines[i + 1]) && lines[i + 1].includes('-');
}

function startsBlock(lines, i) {
  const line = lines[i];
  return (
    RE.fence.test(line) ||
    RE.heading.test(line) ||
    RE.hr.test(line) ||
    RE.quote.test(line) ||
    RE.list.test(line) ||
    isTableStart(lines, i)
  );
}

function indentOf(line) {
  return line.match(/^\s*/)[0].replace(/\t/g, '    ').length;
}

// ---------------------------------------------------------
// 블록 파서
// ---------------------------------------------------------
function parseBlocks(lines) {
  const html = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    if (RE.blank.test(line)) {
      i++;
      continue;
    }

    // 코드 블록
    const fence = line.match(RE.fence);
    if (fence) {
      const marker = fence[1];
      const lang = fence[2];
      const body = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith(marker)) {
        body.push(lines[i]);
        i++;
      }
      i++; // 닫는 펜스
      const cls = lang ? ` class="language-${escapeHtml(lang)}"` : '';
      html.push(`<pre><code${cls}>${escapeHtml(body.join('\n'))}</code></pre>`);
      continue;
    }

    // 제목
    const heading = line.match(RE.heading);
    if (heading) {
      const level = heading[1].length;
      const content = renderInline(heading[2]);
      html.push(`<h${level} id="${escapeHtml(slugify(content))}">${content}</h${level}>`);
      i++;
      continue;
    }

    // 수평선 (리스트보다 먼저 검사: "- - -" 대응)
    if (RE.hr.test(line)) {
      html.push('<hr>');
      i++;
      continue;
    }

    // 인용문
    if (RE.quote.test(line)) {
      const body = [];
      while (i < lines.length && !RE.blank.test(lines[i])) {
        body.push(lines[i].replace(RE.quote, ''));
        i++;
      }
      html.push(`<blockquote>${parseBlocks(body)}</blockquote>`);
      continue;
    }

    // 표
    if (isTableStart(lines, i)) {
      const rows = [];
      rows.push(lines[i]);
      const aligns = splitRow(lines[i + 1]).map((cell) => {
        const c = cell.trim();
        if (c.startsWith(':') && c.endsWith(':')) return 'center';
        if (c.endsWith(':')) return 'right';
        if (c.startsWith(':')) return 'left';
        return '';
      });
      i += 2;
      while (i < lines.length && lines[i].includes('|') && !RE.blank.test(lines[i])) {
        rows.push(lines[i]);
        i++;
      }
      html.push(renderTable(rows, aligns));
      continue;
    }

    // 목록
    if (RE.list.test(line)) {
      const block = [];
      const baseIndent = indentOf(line);
      const isOrdered = (l) => /\d/.test(l.match(RE.list)[2]);
      const ordered = isOrdered(line);
      while (i < lines.length) {
        const cur = lines[i];
        // 같은 깊이에서 목록 종류(번호/기호)가 바뀌면 새 목록으로 분리
        if (block.length && RE.list.test(cur) && indentOf(cur) <= baseIndent && isOrdered(cur) !== ordered) break;
        if (RE.blank.test(cur)) {
          // 빈 줄 다음이 목록 항목이거나 들여쓴 줄이면 계속
          const next = lines[i + 1];
          if (next !== undefined && (RE.list.test(next) || indentOf(next) > 0)) {
            block.push(cur);
            i++;
            continue;
          }
          break;
        }
        if (block.length && indentOf(cur) === 0 && !RE.list.test(cur) && startsBlock(lines, i)) break;
        block.push(cur);
        i++;
      }
      html.push(renderList(block));
      continue;
    }

    // 문단
    const para = [];
    while (i < lines.length && !RE.blank.test(lines[i]) && !(para.length && startsBlock(lines, i))) {
      para.push(lines[i]);
      i++;
    }
    html.push(`<p>${renderInline(para.join('\n').trim())}</p>`);
  }

  return html.join('\n');
}

function splitRow(row) {
  let r = row.trim();
  if (r.startsWith('|')) r = r.slice(1);
  if (r.endsWith('|')) r = r.slice(0, -1);
  return r.split(/(?<!\\)\|/).map((c) => c.trim().replace(/\\\|/g, '|'));
}

function renderTable(rows, aligns) {
  const cell = (tag, text, idx) => {
    const a = aligns[idx] ? ` style="text-align:${aligns[idx]}"` : '';
    return `<${tag}${a}>${renderInline(text)}</${tag}>`;
  };
  const head = splitRow(rows[0]).map((c, idx) => cell('th', c, idx)).join('');
  const body = rows
    .slice(1)
    .map((r) => `<tr>${splitRow(r).map((c, idx) => cell('td', c, idx)).join('')}</tr>`)
    .join('');
  return `<div class="table-wrap"><table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>`;
}

// 들여쓰기를 기준으로 중첩 목록을 처리합니다.
function renderList(lines) {
  const first = lines[0].match(RE.list);
  const baseIndent = indentOf(lines[0]);
  const ordered = /\d/.test(first[2]);
  const start = ordered ? parseInt(first[2], 10) : 1;

  const items = [];
  let current = null;

  for (const line of lines) {
    const m = line.match(RE.list);
    if (m && indentOf(line) <= baseIndent) {
      current = { first: m[3], rest: [] };
      items.push(current);
    } else if (current) {
      current.rest.push(line);
    }
  }

  const body = items
    .map((item) => {
      const minIndent = Math.min(
        ...item.rest.filter((l) => !RE.blank.test(l)).map(indentOf),
        Infinity
      );
      const rest = item.rest.map((l) => l.slice(Math.min(minIndent, indentOf(l))));
      // 바로 이어지는 일반 텍스트는 같은 항목의 문장으로 합칩니다.
      const lead = [item.first];
      while (rest.length && !RE.blank.test(rest[0]) && !RE.list.test(rest[0])) {
        lead.push(rest.shift().trim());
      }
      const nested = rest.length ? parseBlocks(rest) : '';
      return `<li>${renderInline(lead.join('\n'))}${nested}</li>`;
    })
    .join('');

  if (ordered) {
    const s = start !== 1 ? ` start="${start}"` : '';
    return `<ol${s}>${body}</ol>`;
  }
  return `<ul>${body}</ul>`;
}

export function markdownToHtml(markdown) {
  const lines = markdown.replace(/\r\n?/g, '\n').split('\n');
  return parseBlocks(lines);
}
