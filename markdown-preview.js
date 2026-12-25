// 创建时间：2026-12-19
// 创建者：pj
// 作用：将 Markdown 文档安全渲染为受控 HTML，供代码阅读器的 Markdown 预览模式使用。

(function attachWhyWeaveMarkdown(root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.WhyWeaveMarkdown = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function createWhyWeaveMarkdown() {
  const MARKDOWN_EXTENSIONS = new Set(['md', 'markdown']);
  const ALLOWED_LINK_PROTOCOLS = new Set(['http', 'https', 'mailto']);
  let activeImageLabel = '图片';

  // 根据文件扩展名判断是否按 Markdown 文档处理。
  // 输入：filePath 文件路径；输出：布尔值。
  function isMarkdownPath(filePath) {
    if (typeof filePath !== 'string' || !filePath) return false;
    const fileName = filePath.split('/').at(-1).toLowerCase();
    const dot = fileName.lastIndexOf('.');
    if (dot <= 0 || dot === fileName.length - 1) return false;
    return MARKDOWN_EXTENSIONS.has(fileName.slice(dot + 1));
  }

  function escapeHtml(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // 清理链接地址，只允许 HTTP(S)、mailto、锚点与相对路径，拒绝脚本等危险协议。
  // 输入：rawUrl 原始地址；输出：可用地址或 null。
  function sanitizeUrl(rawUrl) {
    const value = String(rawUrl ?? '').trim();
    if (!value) return null;
    const cleaned = value.replace(/[\u0000-\u0020\u007f]+/g, '');
    if (!cleaned) return null;
    if (cleaned.startsWith('//')) return null;
    const scheme = /^([a-zA-Z][a-zA-Z0-9+.-]*):/.exec(cleaned);
    if (scheme && !ALLOWED_LINK_PROTOCOLS.has(scheme[1].toLowerCase())) return null;
    return cleaned;
  }

  // 解析行内 Markdown：代码、链接、强调与删除线，所有文本均先转义再还原占位符。
  // 输入：raw 行内文本、depth 递归深度，图片无 alt 时使用当前活动语言的占位标签；输出：安全 HTML 字符串。
  function renderInline(raw, depth = 0) {
    const source = String(raw ?? '')
      .replace(/\r\n?/g, '\n')
      .replace(/[\uE000\uE001]/g, '');
    if (!source) return '';
    if (depth > 8) return escapeHtml(source);

    const tokens = [];
    const store = (html) => {
      tokens.push(html);
      return `\uE000${tokens.length - 1}\uE001`;
    };

    let text = source.replace(/\\([\\`*_{}\[\]()#+\-.!>~|])/g, (_match, char) => (
      store(escapeHtml(char))
    ));

    text = text.replace(/(`+)([\s\S]*?)\1/g, (_match, _ticks, code) => {
      let value = code.replace(/\n/g, ' ');
      if (value.startsWith(' ') && value.endsWith(' ') && value.trim()) {
        value = value.slice(1, -1);
      }
      return store(`<code>${escapeHtml(value)}</code>`);
    });

    text = text.replace(
      /!\[([^\]]*)\]\(\s*([^\s)]+)(?:\s+["']([^"']*)["'])?\s*\)/g,
      (_match, alt, url, title) => {
        const safeUrl = sanitizeUrl(url);
        if (!safeUrl) return store(escapeHtml(alt));
        const label = alt || activeImageLabel;
        const titleText = title ? `${title} · ${safeUrl}` : safeUrl;
        return store(`<span class="markdown-image-placeholder" title="${escapeHtml(titleText)}">${escapeHtml(label)}</span>`);
      },
    );

    text = text.replace(
      /\[([^\]]+)\]\(\s*([^\s)]+)(?:\s+["']([^"']*)["'])?\s*\)/g,
      (_match, label, url, title) => {
        const labelHtml = renderInline(label, depth + 1);
        const safeUrl = sanitizeUrl(url);
        if (!safeUrl) return store(labelHtml);
        const titleAttr = title ? ` title="${escapeHtml(title)}"` : '';
        return store(`<a href="${escapeHtml(safeUrl)}"${titleAttr} target="_blank" rel="noopener noreferrer">${labelHtml}</a>`);
      },
    );

    text = text.replace(/<((?:https?:\/\/|mailto:)[^>\s]+)>/gi, (match, url) => {
      const safeUrl = sanitizeUrl(url);
      if (!safeUrl) return match;
      return store(`<a href="${escapeHtml(safeUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(url)}</a>`);
    });

    text = escapeHtml(text);
    text = text.replace(/(\*\*|__)(?=\S)([\s\S]*?\S)\1/g, '<strong>$2</strong>');
    text = text.replace(/(^|[^\w*])\*(?=\S)([^*\n]*?\S)\*(?=[^\w*]|$)/g, '$1<em>$2</em>');
    text = text.replace(/(^|[^\w_])_(?=\S)([^_\n]*?\S)_(?=[^\w_]|$)/g, '$1<em>$2</em>');
    text = text.replace(/~~(?=\S)([\s\S]*?\S)~~/g, '<del>$1</del>');

    return text.replace(/\uE000(\d+)\uE001/g, (_match, index) => tokens[Number(index)] ?? '');
  }

  // 匹配行首列表标记，识别无序列表与有序列表的缩进、类型和正文。
  // 输入：line 单行文本；输出：列表项信息或 null。
  function matchListItem(line) {
    const match = /^( *)([-+*]|\d+[.)])(?:[ \t]+(.*)|[ \t]*)$/.exec(line);
    if (!match) return null;
    const indent = match[1].length;
    if (indent > 3) return null;
    return {
      indent,
      marker: match[2],
      content: match[3] || '',
      ordered: /\d/.test(match[2]),
      number: Number.parseInt(match[2], 10) || 1,
    };
  }

  // 判断一行是否开启围栏代码块。
  function matchFence(line) {
    const match = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line);
    if (!match) return null;
    const fence = match[1];
    const info = match[2].trim();
    if (fence[0] === '`' && info.includes('`')) return null;
    return { char: fence[0], length: fence.length, info };
  }

  function isThematicBreak(line) {
    return /^ {0,3}((\*[ \t]*){3,}|(-[ \t]*){3,}|(_[ \t]*){3,})$/.test(line);
  }

  function matchAtxHeading(line) {
    const match = /^ {0,3}(#{1,6})(?:[ \t]+(.*))?$/.exec(line);
    if (!match) return null;
    const content = (match[2] || '').replace(/[ \t]+#+[ \t]*$/, '').trim();
    return { level: match[1].length, content };
  }

  // 将表格行拆分为单元格，支持反斜杠转义的竖线并移除首尾竖线。
  function splitTableRow(line) {
    const cells = [];
    let current = '';
    const trimmed = line.trim().replace(/^\|/, '').replace(/\|$/, '');
    for (let index = 0; index < trimmed.length; index += 1) {
      const char = trimmed[index];
      if (char === '\\' && trimmed[index + 1] === '|') {
        current += '|';
        index += 1;
        continue;
      }
      if (char === '|') {
        cells.push(current.trim());
        current = '';
        continue;
      }
      current += char;
    }
    cells.push(current.trim());
    return cells;
  }

  function parseTableDelimiter(line) {
    if (!line || !line.includes('|')) return null;
    const cells = splitTableRow(line);
    if (cells.length === 0) return null;
    const alignments = [];
    for (const cell of cells) {
      if (!/^:?-{1,}:?$/.test(cell.trim())) return null;
      const value = cell.trim();
      if (value.startsWith(':') && value.endsWith(':')) alignments.push('center');
      else if (value.endsWith(':')) alignments.push('right');
      else if (value.startsWith(':')) alignments.push('left');
      else alignments.push(null);
    }
    return alignments;
  }

  function isTableStart(lines, index) {
    if (index + 1 >= lines.length) return false;
    const header = lines[index];
    if (!header.includes('|')) return false;
    const alignments = parseTableDelimiter(lines[index + 1]);
    if (!alignments) return false;
    return splitTableRow(header).length === alignments.length;
  }

  function renderTable(lines, startIndex) {
    const headers = splitTableRow(lines[startIndex]);
    const alignments = parseTableDelimiter(lines[startIndex + 1]) || [];
    let index = startIndex + 2;
    const rows = [];
    while (index < lines.length && lines[index].trim() && lines[index].includes('|')) {
      rows.push(splitTableRow(lines[index]));
      index += 1;
    }
    const cellHtml = (tag, content, columnIndex) => {
      const alignment = alignments[columnIndex];
      const className = alignment ? ` class="align-${alignment}"` : '';
      return `<${tag}${className}>${renderInline(content)}</${tag}>`;
    };
    const headerHtml = headers.map((cell, columnIndex) => cellHtml('th', cell, columnIndex)).join('');
    const bodyHtml = rows.map((row) => {
      const cells = headers.map((_cell, columnIndex) => (
        cellHtml('td', row[columnIndex] || '', columnIndex)
      )).join('');
      return `<tr>${cells}</tr>`;
    }).join('');
    return {
      html: `<table><thead><tr>${headerHtml}</tr></thead>${bodyHtml ? `<tbody>${bodyHtml}</tbody>` : ''}</table>`,
      nextIndex: index,
    };
  }

  function isBlockStart(lines, index) {
    const line = lines[index];
    if (!line.trim()) return true;
    if (matchFence(line) || matchAtxHeading(line) || isThematicBreak(line)) return true;
    if (/^ {0,3}>/.test(line)) return true;
    if (matchListItem(line)) return true;
    if (isTableStart(lines, index)) return true;
    if (/^ {4}/.test(line)) return true;
    return false;
  }

  // 渲染列表块，按缩进收集子项并递归渲染嵌套列表、引用与代码块。
  // 输入：lines 行数组、startIndex 起始行号；输出：{ html, nextIndex }。
  function renderList(lines, startIndex) {
    const first = matchListItem(lines[startIndex]);
    const baseIndent = first.indent;
    const ordered = first.ordered;
    const startNumber = first.number;
    let index = startIndex;
    let loose = false;
    const items = [];

    while (index < lines.length) {
      const match = matchListItem(lines[index]);
      if (!match || match.ordered !== ordered || match.indent !== baseIndent) break;
      const contentIndent = match.indent + match.marker.length + 1;
      const itemLines = [match.content];
      index += 1;
      let pendingBlank = 0;

      while (index < lines.length) {
        const line = lines[index];
        if (!line.trim()) {
          pendingBlank += 1;
          index += 1;
          continue;
        }
        const nextMatch = matchListItem(line);
        if (nextMatch && nextMatch.indent === baseIndent) {
          if (pendingBlank > 0 && nextMatch.ordered === ordered) loose = true;
          break;
        }
        const lineIndent = /^ */.exec(line)[0].length;
        if (lineIndent > baseIndent) {
          if (pendingBlank > 0) {
            for (let blankIndex = 0; blankIndex < pendingBlank; blankIndex += 1) itemLines.push('');
            pendingBlank = 0;
            loose = true;
          }
          const removeCount = Math.min(lineIndent, contentIndent);
          itemLines.push(line.slice(removeCount));
          index += 1;
          continue;
        }
        if (pendingBlank === 0 && !isBlockStart(lines, index)) {
          itemLines.push(line.trim());
          index += 1;
          continue;
        }
        break;
      }

      if (pendingBlank > 0) {
        const following = matchListItem(lines[index] || '');
        if (following && following.indent === baseIndent && following.ordered === ordered) {
          loose = true;
        }
      }

      items.push(itemLines);
      const following = matchListItem(lines[index] || '');
      if (!following || following.ordered !== ordered || following.indent !== baseIndent) break;
    }

    const itemsHtml = items.map((itemLines) => {
      let taskState = null;
      const taskMatch = /^\[([ xX])\]\s+([\s\S]*)$/.exec(itemLines[0].trimStart());
      if (taskMatch) {
        taskState = taskMatch[1].toLowerCase() === 'x';
        itemLines[0] = itemLines[0].replace(/^(\s*)\[([ xX])\]\s+/, '$1');
      }
      let body = renderBlocks(itemLines);
      if (!loose && body.startsWith('<p>')) {
        const paragraphEnd = body.indexOf('</p>');
        if (paragraphEnd !== -1) {
          body = `${body.slice(3, paragraphEnd)}${body.slice(paragraphEnd + 4)}`;
        }
      }
      const checkbox = taskState === null
        ? ''
        : `<input type="checkbox" class="markdown-task-checkbox" disabled${taskState ? ' checked' : ''}>`;
      return `<li>${checkbox}${body}</li>`;
    }).join('');

    if (ordered) {
      const startAttr = startNumber !== 1 ? ` start="${startNumber}"` : '';
      return { html: `<ol${startAttr}>${itemsHtml}</ol>`, nextIndex: index };
    }
    return { html: `<ul>${itemsHtml}</ul>`, nextIndex: index };
  }

  // 渲染块级 Markdown：标题、段落、列表、引用、代码块、表格与分隔线。
  // 输入：lines 行数组；输出：HTML 字符串。
  function renderBlocks(lines) {
    let html = '';
    let index = 0;
    while (index < lines.length) {
      const line = lines[index];
      if (!line.trim()) {
        index += 1;
        continue;
      }

      const fence = matchFence(line);
      if (fence) {
        const codeLines = [];
        index += 1;
        while (index < lines.length) {
          const closing = new RegExp(`^ {0,3}${fence.char}{${fence.length},}\\s*$`);
          if (closing.test(lines[index])) {
            index += 1;
            break;
          }
          codeLines.push(lines[index]);
          index += 1;
        }
        const language = fence.info.split(/\s+/)[0].replace(/[^A-Za-z0-9_+-]/g, '');
        const classAttr = language ? ` class="language-${language}"` : '';
        html += `<pre><code${classAttr}>${escapeHtml(codeLines.join('\n'))}</code></pre>`;
        continue;
      }

      if (/^ {4}/.test(line)) {
        const codeLines = [];
        while (index < lines.length && (/^ {4}/.test(lines[index]) || !lines[index].trim())) {
          codeLines.push(lines[index].replace(/^ {4}/, ''));
          index += 1;
        }
        while (codeLines.length > 0 && !codeLines.at(-1).trim()) codeLines.pop();
        html += `<pre><code>${escapeHtml(codeLines.join('\n'))}</code></pre>`;
        continue;
      }

      const heading = matchAtxHeading(line);
      if (heading) {
        html += `<h${heading.level}>${renderInline(heading.content)}</h${heading.level}>`;
        index += 1;
        continue;
      }

      if (isThematicBreak(line)) {
        html += '<hr>';
        index += 1;
        continue;
      }

      if (/^ {0,3}>/.test(line)) {
        const quoteLines = [];
        while (index < lines.length && /^ {0,3}>/.test(lines[index])) {
          quoteLines.push(lines[index].replace(/^ {0,3}> ?/, ''));
          index += 1;
        }
        html += `<blockquote>${renderBlocks(quoteLines)}</blockquote>`;
        continue;
      }

      if (isTableStart(lines, index)) {
        const table = renderTable(lines, index);
        html += table.html;
        index = table.nextIndex;
        continue;
      }

      if (
        index + 1 < lines.length
        && /^ {0,3}(=+|-+)\s*$/.test(lines[index + 1])
      ) {
        const level = lines[index + 1].trim().startsWith('=') ? 1 : 2;
        html += `<h${level}>${renderInline(line.trim())}</h${level}>`;
        index += 2;
        continue;
      }

      const listItem = matchListItem(line);
      if (listItem) {
        const list = renderList(lines, index);
        html += list.html;
        index = list.nextIndex;
        continue;
      }

      const paragraphLines = [line.trim()];
      index += 1;
      while (index < lines.length && lines[index].trim() && !isBlockStart(lines, index)) {
        if (
          index + 1 < lines.length
          && /^ {0,3}(=+|-+)\s*$/.test(lines[index + 1])
        ) {
          break;
        }
        paragraphLines.push(lines[index].trim());
        index += 1;
      }
      html += `<p>${renderInline(paragraphLines.join('\n'))}</p>`;
    }
    return html;
  }

  // 渲染完整 Markdown 文档，统一换行符与制表符后交给块级解析器。
  // 输入：source Markdown 源文本、options.language 用于选择图片占位标签语言；输出：安全 HTML 字符串。
  function render(source, options = {}) {
    const normalized = String(source ?? '')
      .replace(/\r\n?/g, '\n')
      .replace(/\t/g, '  ')
      .replace(/[\uE000\uE001]/g, '');
    if (!normalized.trim()) return '';
    const previousImageLabel = activeImageLabel;
    activeImageLabel = options?.language === 'en' ? 'Image' : '图片';
    try {
      return renderBlocks(normalized.split('\n'));
    } finally {
      activeImageLabel = previousImageLabel;
    }
  }

  return {
    isMarkdownPath,
    sanitizeUrl,
    render,
  };
}));
