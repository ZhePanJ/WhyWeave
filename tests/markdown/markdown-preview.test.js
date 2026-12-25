// 创建时间：2026-12-19
// 创建者：pj
// 作用：验证 Markdown 文件识别、块级与行内渲染、链接协议过滤及危险 HTML 转义。

const test = require('node:test');
const assert = require('node:assert/strict');
const { isMarkdownPath, sanitizeUrl, render } = require('../../markdown-preview');

test('isMarkdownPath 仅识别 .md 与 .markdown 文件', () => {
  assert.equal(isMarkdownPath('README.md'), true);
  assert.equal(isMarkdownPath('docs/Guide.MARKDOWN'), true);
  assert.equal(isMarkdownPath('src/app.js'), false);
  assert.equal(isMarkdownPath('.md'), false);
  assert.equal(isMarkdownPath(''), false);
  assert.equal(isMarkdownPath(null), false);
});

test('sanitizeUrl 允许 HTTP(S)、mailto、相对地址并拒绝危险协议', () => {
  assert.equal(sanitizeUrl('https://example.com/a'), 'https://example.com/a');
  assert.equal(sanitizeUrl('mailto:test@example.com'), 'mailto:test@example.com');
  assert.equal(sanitizeUrl('./docs/readme.md'), './docs/readme.md');
  assert.equal(sanitizeUrl('#section'), '#section');
  assert.equal(sanitizeUrl('javascript:alert(1)'), null);
  assert.equal(sanitizeUrl(' JaVaScRiPt:alert(1)'), null);
  assert.equal(sanitizeUrl('data:text/html,hi'), null);
  assert.equal(sanitizeUrl('//evil.example'), null);
});

test('render 渲染标题、段落、强调、代码、链接与分隔线', () => {
  const html = render([
    '# 标题',
    '',
    '正文 **粗体** 与 *斜体*、~~删除~~ 和 `code`。',
    '',
    '---',
    '',
    '[文档](https://example.com "说明") 与 <mailto:test@example.com>',
  ].join('\n'));
  assert.equal(html,
    '<h1>标题</h1>'
    + '<p>正文 <strong>粗体</strong> 与 <em>斜体</em>、<del>删除</del> 和 <code>code</code>。</p>'
    + '<hr>'
    + '<p><a href="https://example.com" title="说明" target="_blank" rel="noopener noreferrer">文档</a> 与 '
    + '<a href="mailto:test@example.com" target="_blank" rel="noopener noreferrer">mailto:test@example.com</a></p>');
});

test('render 渲染围栏代码块并保留原始 Markdown 字符', () => {
  const html = render('```js\n# 不是标题\nconst a = 1 < 2 && true;\n```');
  assert.equal(html, '<pre><code class="language-js"># 不是标题\nconst a = 1 &lt; 2 &amp;&amp; true;</code></pre>');
  assert.equal(render('~~~\n**not bold**\n~~~'), '<pre><code>**not bold**</code></pre>');
});

test('render 渲染列表、嵌套列表、任务列表与引用', () => {
  const html = render([
    '- 项目一',
    '- 项目二',
    '  - 嵌套',
    '',
    '1. 第一',
    '2. 第二',
    '',
    '- [x] 完成',
    '- [ ] 待办',
    '',
    '> 引用 **内容**',
  ].join('\n'));
  assert.equal(html,
    '<ul><li>项目一</li><li>项目二<ul><li>嵌套</li></ul></li></ul>'
    + '<ol><li>第一</li><li>第二</li></ol>'
    + '<ul><li><input type="checkbox" class="markdown-task-checkbox" disabled checked>完成</li>'
    + '<li><input type="checkbox" class="markdown-task-checkbox" disabled>待办</li></ul>'
    + '<blockquote><p>引用 <strong>内容</strong></p></blockquote>');
});

test('render 渲染表格与对齐方式', () => {
  const html = render([
    '| 名称 | 数量 | 说明 |',
    '| :--- | ---: | :---: |',
    '| A | 1 | x |',
    '| B | 2 | y \\| z |',
  ].join('\n'));
  assert.equal(html,
    '<table><thead><tr>'
    + '<th class="align-left">名称</th>'
    + '<th class="align-right">数量</th>'
    + '<th class="align-center">说明</th>'
    + '</tr></thead><tbody>'
    + '<tr><td class="align-left">A</td><td class="align-right">1</td><td class="align-center">x</td></tr>'
    + '<tr><td class="align-left">B</td><td class="align-right">2</td><td class="align-center">y | z</td></tr>'
    + '</tbody></table>');
});

test('render 转义原始 HTML 并拒绝 javascript 链接', () => {
  const html = render('<script>alert(1)</script>\n\n[x](javascript:alert(1))\n\n![a](data:text/html,hi)');
  assert.equal(html.includes('<script'), false);
  assert.equal(html.includes('javascript:'), false);
  assert.equal(html.includes('href="data:'), false);
  assert.equal(html.includes('&lt;script&gt;alert(1)&lt;/script&gt;'), true);
  assert.equal(html.includes('<p>x)</p>'), true);
  assert.equal(html.includes('data:text/html'), false);
  assert.equal(html.includes('<p>a</p>'), true);
});

test('render 处理 Setext 标题、转义字符与空文档', () => {
  assert.equal(render('标题\n===\n\n文本\n---'), '<h1>标题</h1><h2>文本</h2>');
  assert.equal(render('\\*不是斜体\\*'), '<p>*不是斜体*</p>');
  assert.equal(render('   \n\n'), '');
  assert.equal(render(null), '');
});


test('render 支持按语言选择无 alt 图片的占位标签', () => {
  assert.equal(render('![](https://example.com/a.png)').includes('>图片</span>'), true);
  assert.equal(render('![](https://example.com/a.png)', { language: 'en' }).includes('>Image</span>'), true);
  assert.equal(render('![logo](https://example.com/a.png)', { language: 'en' }).includes('>logo</span>'), true);
});
