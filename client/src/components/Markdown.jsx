// A tiny, safe Markdown renderer for shared notes: **bold**, `code`, ``` code blocks ```, "- " lists and "1. " lists.
// It builds React elements (never raw HTML), so a note can't inject scripts.
function inline(text, key) {
  return text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((part, i) => {
    if (/^\*\*[^*]+\*\*$/.test(part)) return <b key={`${key}-${i}`}>{part.slice(2, -2)}</b>;
    if (/^`[^`]+`$/.test(part)) return <code key={`${key}-${i}`}>{part.slice(1, -1)}</code>;
    return part;
  });
}

export default function Markdown({ text = '' }) {
  const out = [];
  const lines = text.replace(/\r/g, '').split('\n');
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (line.trim().startsWith('```')) {
      const code = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) code.push(lines[i++]);
      i++;
      out.push(<pre key={out.length}><code>{code.join('\n')}</code></pre>);
    } else if (/^\s*\d+\.\s/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*\d+\.\s/.test(lines[i])) items.push(lines[i++].replace(/^\s*\d+\.\s/, ''));
      out.push(<ol key={out.length}>{items.map((t, j) => <li key={j}>{inline(t, j)}</li>)}</ol>);
    } else if (/^\s*[-*]\s/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*[-*]\s/.test(lines[i])) items.push(lines[i++].replace(/^\s*[-*]\s/, ''));
      out.push(<ul key={out.length}>{items.map((t, j) => <li key={j}>{inline(t, j)}</li>)}</ul>);
    } else if (!line.trim()) {
      i++;
    } else {
      const para = [];
      while (i < lines.length && lines[i].trim() && !/^\s*(\d+\.|[-*])\s/.test(lines[i]) && !lines[i].trim().startsWith('```')) para.push(lines[i++]);
      out.push(<p key={out.length}>{para.map((t, j) => <span key={j}>{j > 0 && <br />}{inline(t, j)}</span>)}</p>);
    }
  }
  return <div className="note-body">{out}</div>;
}
