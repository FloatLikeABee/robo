#!/usr/bin/env python3
"""Serve the Notable v1.5.1 three-pane notebook.

The Electron renderer stays unbuilt. Notes are markdown files under NOTABLE_DATA.
"""
import html
import json
import os
import re
import shutil
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, unquote, urlparse

ROOT = Path(__file__).resolve().parents[1]
RENDERER = Path(os.environ.get("NOTABLE_RENDERER", ROOT / "notable" / "src" / "renderer" / "index.html"))
DATA = Path(os.environ.get("NOTABLE_DATA", ROOT / "data" / "notable"))
TUTORIAL = ROOT / "notable" / "resources" / "tutorial" / "notes"
PORT = int(os.environ.get("NOTABLE_PORT", "7021"))

THEME = """<title>Notable</title>
<style>
html, body, .theme-dark .sidebar, .theme-dark .middlebar, .theme-dark .mainbar { background: #11151B; color: #E5EDF5; }
button, a { color: #65D6C4; }
::selection { background: #83B9FF; }
.sidebar { overflow: auto; padding: 8px 0; }
.side-item, .note-item { display: flex; justify-content: space-between; width: 100%; text-align: left; background: transparent; color: #E5EDF5; border: 0; padding: 7px 12px; cursor: pointer; }
.side-item[aria-current="true"], .note-item[aria-current="true"] { background: #1C2630; color: #65D6C4; }
.side-label { padding: 12px 12px 4px; font-size: 12px; letter-spacing: 0.04em; text-transform: uppercase; color: #83B9FF; }
.notable-search { width: calc(100% - 16px); margin: 6px 8px; box-sizing: border-box; background: #151B23; color: #E5EDF5; border: 1px solid #34404D; border-radius: 6px; padding: 6px 8px; }
.notable-split { display: flex; flex: 1; min-height: 0; height: 0; }
.notable-preview, .notable-editor { flex: 1; min-width: 0; min-height: 0; overflow: auto; padding: 20px 28px; background: #11151B; color: #E5EDF5; }
.notable-preview h1 { font-size: 28px; margin: 0 0 12px; }
.notable-preview h2 { font-size: 22px; margin: 18px 0 8px; }
.notable-preview pre { background: #151B23; border: 1px solid #34404D; border-radius: 6px; padding: 12px; overflow: auto; }
.notable-preview code { font-family: ui-monospace, monospace; }
.notable-editor { width: 50%; box-sizing: border-box; border: 0; border-right: 1px solid #34404D; resize: none; font-family: ui-monospace, monospace; }
.tool { background: transparent; color: #65D6C4; border: 1px solid #34404D; border-radius: 6px; margin-left: 8px; padding: 4px 10px; cursor: pointer; }
</style>
<script src="/notebook.js" defer></script>
"""

NOTEBOOK_JS = r"""
document.addEventListener('DOMContentLoaded', () => {
  const data = JSON.parse(document.getElementById('notable-data').textContent);
  const listEl = document.querySelector('.middlebar .layout-content');
  const preview = document.querySelector('.notable-preview');
  const editor = document.querySelector('.notable-editor');
  const search = document.querySelector('.notable-search');
  let filter = 'all';
  let selected = data.selected;
  function titleOf(note) { return (note.title || note.file).toLowerCase(); }
  function visible(note) {
    const q = search.value.trim().toLowerCase();
    if (q && !titleOf(note).includes(q)) return false;
    if (filter === 'all') return true;
    if (filter.startsWith('nb:')) return note.notebooks.includes(filter.slice(3));
    if (filter.startsWith('tag:')) return note.tags.includes(filter.slice(4));
    return true;
  }
  function renderList() {
    listEl.textContent = '';
    data.notes.filter(visible).forEach((note) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'note-item';
      b.textContent = note.title;
      if (note.file === selected) b.setAttribute('aria-current', 'true');
      b.onclick = () => select(note.file);
      listEl.appendChild(b);
    });
  }
  function esc(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function inline(s) {
    return esc(s).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');
  }
  function renderMd(text) {
    text = text.replace(/^---[\s\S]*?---\n?/, '');
    return text.split('```').map((part, i) => {
      if (i % 2 === 1) return '<pre><code>' + esc(part.replace(/^\n|\n$/g, '')) + '</code></pre>';
      const out = [];
      let para = [];
      let items = [];
      const flushPara = () => { if (para.length) { out.push('<p>' + inline(para.join(' ')) + '</p>'); para = []; } };
      const flushItems = () => { if (items.length) { out.push('<ul>' + items.map((x) => '<li>' + inline(x) + '</li>').join('') + '</ul>'); items = []; } };
      part.split('\n').forEach((line) => {
        if (line.startsWith('### ')) { flushPara(); flushItems(); out.push('<h3>' + inline(line.slice(4)) + '</h3>'); }
        else if (line.startsWith('## ')) { flushPara(); flushItems(); out.push('<h2>' + inline(line.slice(3)) + '</h2>'); }
        else if (line.startsWith('# ')) { flushPara(); flushItems(); out.push('<h1>' + inline(line.slice(2)) + '</h1>'); }
        else if (/^\s*[-*] /.test(line)) { flushPara(); items.push(line.replace(/^\s*[-*] /, '')); }
        else if (!line.trim()) { flushPara(); flushItems(); }
        else { flushItems(); para.push(line.trim()); }
      });
      flushPara(); flushItems();
      return out.join('');
    }).join('');
  }
  function showPreview(raw) { preview.innerHTML = renderMd(raw); }
  async function select(file) {
    selected = file;
    const note = data.notes.find((n) => n.file === file);
    const raw = await fetch('/api/notes/' + encodeURIComponent(file)).then((r) => r.text());
    editor.value = raw;
    showPreview(raw);
    renderList();
  }
  document.querySelectorAll('.side-item').forEach((b) => {
    b.onclick = () => {
      filter = b.dataset.filter;
      document.querySelectorAll('.side-item').forEach((x) => x.removeAttribute('aria-current'));
      b.setAttribute('aria-current', 'true');
      renderList();
    };
  });
  search.addEventListener('input', renderList);
  editor.addEventListener('input', () => showPreview(editor.value));
  document.querySelector('.tool-save').onclick = async () => {
    await fetch('/api/notes/' + encodeURIComponent(selected), { method: 'PUT', body: editor.value });
    showPreview(editor.value);
  };
  renderList();
});
"""


def note_file(root, name):
    name = (name or "").strip()
    if (
        not name.endswith(".md")
        or "/" in name
        or "\\" in name
        or name.startswith(".")
        or ".." in name
    ):
        raise ValueError("bad note name")
    root.mkdir(parents=True, exist_ok=True)
    path = (root / name).resolve()
    if path.parent != root.resolve():
        raise ValueError("bad note name")
    return path


def ensure_tutorial(root):
    root.mkdir(parents=True, exist_ok=True)
    if any(p.suffix == ".md" and p.is_file() for p in root.iterdir()):
        return
    if not TUTORIAL.is_dir():
        return
    for src in TUTORIAL.iterdir():
        if src.is_file() and src.suffix == ".md":
            shutil.copy2(src, root / src.name)


def parse_note(name, text):
    title = name[:-3]
    tags = []
    if text.startswith("---"):
        end = text.find("\n---", 3)
        if end != -1:
            raw = text[3:end]
            found = re.search(r"^title:\s*['\"]?(.*?)['\"]?\s*$", raw, re.M)
            if found and found.group(1).strip():
                title = found.group(1).strip()
            listed = re.search(r"^tags:\s*\[(.*)\]\s*$", raw, re.M)
            if listed:
                tags = [part.strip().strip("'\"") for part in listed.group(1).split(",") if part.strip()]
    notebooks = [tag.split("/", 1)[1] for tag in tags if tag.startswith("Notebooks/")]
    plain = [tag for tag in tags if not tag.startswith("Notebooks/") and not tag.startswith("__")]
    return {"file": name, "title": title, "tags": plain, "notebooks": notebooks}


def load_notes(root):
    ensure_tutorial(root)
    notes = []
    for path in sorted(root.glob("*.md")):
        if path.is_file():
            notes.append(parse_note(path.name, path.read_text(encoding="utf-8", errors="replace")))
    notes.sort(key=lambda note: note["title"].lower())
    return notes


def esc(text):
    return html.escape(text or "", quote=True)


def inline_md(text):
    safe = esc(text)
    safe = re.sub(r"`([^`]+)`", r"<code>\1</code>", safe)
    safe = re.sub(r"\*\*([^*]+)\*\*", r"<strong>\1</strong>", safe)
    return re.sub(r"\[([^\]]+)\]\([^)]+\)", r"\1", safe)


def render_md(text):
    text = re.sub(r"^---[\s\S]*?---\n?", "", text or "", count=1)
    chunks = []
    for index, part in enumerate(re.split(r"```", text)):
        if index % 2 == 1:
            chunks.append(f"<pre><code>{esc(part.strip(chr(10)))}</code></pre>")
            continue
        out = []
        para = []
        items = []

        def flush_para():
            if para:
                out.append("<p>" + inline_md(" ".join(para)) + "</p>")
                para.clear()

        def flush_items():
            if items:
                out.append("<ul>" + "".join(f"<li>{inline_md(item)}</li>" for item in items) + "</ul>")
                items.clear()

        for line in part.split("\n"):
            if line.startswith("### "):
                flush_para(); flush_items(); out.append(f"<h3>{inline_md(line[4:])}</h3>")
            elif line.startswith("## "):
                flush_para(); flush_items(); out.append(f"<h2>{inline_md(line[3:])}</h2>")
            elif line.startswith("# "):
                flush_para(); flush_items(); out.append(f"<h1>{inline_md(line[2:])}</h1>")
            elif re.match(r"^\s*[-*] ", line):
                flush_para(); items.append(re.sub(r"^\s*[-*] ", "", line))
            elif not line.strip():
                flush_para(); flush_items()
            else:
                flush_items(); para.append(line.strip())
        flush_para(); flush_items()
        chunks.append("".join(out))
    return "".join(chunks)


def side_button(label, count, filt, current):
    mark = ' aria-current="true"' if current else ""
    return (
        f'<button type="button" class="side-item" data-filter="{esc(filt)}"{mark}>'
        f"<span>{esc(label)}</span><span>{count}</span></button>"
    )


def render_page(root, selected_name):
    notes = load_notes(root)
    selected = next((note for note in notes if note["file"] == selected_name), None)
    if selected is None:
        selected = next((note for note in notes if note["file"] == "Welcome to Notable.md"), notes[0] if notes else None)
    notebooks = {}
    tags = {}
    for note in notes:
        for name in note["notebooks"]:
            notebooks[name] = notebooks.get(name, 0) + 1
        for name in note["tags"]:
            tags[name] = tags.get(name, 0) + 1
    sidebar = ['<div class="sidebar layout column">']
    sidebar.append(side_button("All Notes", len(notes), "all", True))
    sidebar.append(f'<div class="side-label">Notebooks</div>')
    sidebar.append(side_button("Notebooks", sum(notebooks.values()), "all", False))
    for name, count in sorted(notebooks.items()):
        sidebar.append(side_button(name, count, "nb:" + name, False))
    sidebar.append(f'<div class="side-label">Tags</div>')
    sidebar.append(side_button("Tags", sum(tags.values()), "all", False))
    for name, count in sorted(tags.items()):
        sidebar.append(side_button(name, count, "tag:" + name, False))
    sidebar.append("</div>")
    items = []
    for note in notes:
        current = selected and note["file"] == selected["file"]
        mark = ' aria-current="true"' if current else ""
        items.append(
            f'<button type="button" class="note-item" data-file="{esc(note["file"])}"{mark}>{esc(note["title"])}</button>'
        )
    middle = (
        '<div class="middlebar layout column">'
        '<div class="layout-header toolbar"><input class="notable-search" aria-label="Search" placeholder="Search"></div>'
        '<div class="layout-header list-header">Title</div>'
        f'<div class="layout-content">{"".join(items)}</div></div>'
    )
    raw = ""
    if selected:
        raw = (root / selected["file"]).read_text(encoding="utf-8", errors="replace")
    rendered = render_md(raw) if selected else "<p>No notes yet</p>"
    main = (
        '<div class="mainbar layout column"><div class="layout-header toolbar">'
        '<button type="button" class="tool tool-save">Save</button></div>'
        '<div class="notable-split">'
        f'<textarea class="notable-editor" aria-label="Markdown">{esc(raw)}</textarea>'
        f'<div class="notable-preview">{rendered}</div></div></div>'
    )
    shell = RENDERER.read_text(encoding="utf-8")
    shell = shell.replace('<div class="sidebar layout column"></div>', "".join(sidebar), 1)
    shell = shell.replace(
        '<div class="middlebar layout column"><div class="layout-header toolbar"></div><div class="layout-header list-header"></div><div class="layout-content"></div></div>',
        middle,
        1,
    )
    shell = shell.replace(
        '<div class="mainbar layout column"><div class="layout-header toolbar"></div></div>',
        main,
        1,
    )
    payload = json.dumps({"notes": notes, "selected": selected["file"] if selected else ""})
    extra = THEME + f'<script type="application/json" id="notable-data">{payload}</script>'
    if "<title>" not in shell:
        shell = shell.replace("</style>", "</style>" + extra, 1)
    return shell


class Handler(BaseHTTPRequestHandler):
    def log_message(self, fmt, *args):
        return

    def _send(self, code, body, content_type):
        data = body if isinstance(body, bytes) else body.encode()
        self.send_response(code)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def _note_name(self):
        raw = urlparse(self.path).path
        prefix = "/api/notes/"
        if not raw.startswith(prefix):
            return ""
        return unquote(raw[len(prefix):])

    def do_GET(self):
        parsed = urlparse(self.path)
        if parsed.path in ("/", "/index.html"):
            chosen = parse_qs(parsed.query).get("note", [""])[0]
            self._send(200, render_page(DATA, unquote(chosen)), "text/html; charset=utf-8")
            return
        if parsed.path == "/notebook.js":
            self._send(200, NOTEBOOK_JS, "text/javascript; charset=utf-8")
            return
        if parsed.path == "/api/notes":
            self._send(200, json.dumps(load_notes(DATA)), "application/json")
            return
        if parsed.path.startswith("/api/notes/"):
            try:
                target = note_file(DATA, self._note_name())
            except ValueError:
                self._send(400, "bad note name", "text/plain")
                return
            if not target.is_file():
                self._send(404, "not found", "text/plain")
                return
            self._send(200, target.read_bytes(), "text/markdown; charset=utf-8")
            return
        self._send(404, "not found", "text/plain")

    def do_PUT(self):
        if not urlparse(self.path).path.startswith("/api/notes/"):
            self._send(404, "not found", "text/plain")
            return
        try:
            target = note_file(DATA, self._note_name())
        except ValueError:
            self._send(400, "bad note name", "text/plain")
            return
        length = int(self.headers.get("Content-Length", "0"))
        if length > 2_000_000:
            self._send(413, "too large", "text/plain")
            return
        target.write_bytes(self.rfile.read(length))
        self._send(204, b"", "text/plain")


def serve(port=PORT):
    import socket
    import threading
    ThreadingHTTPServer.allow_reuse_address = True
    httpd = ThreadingHTTPServer(("127.0.0.1", port), Handler)
    try:
        sock = socket.socket(socket.AF_INET6, socket.SOCK_STREAM)
        sock.setsockopt(socket.IPPROTO_IPV6, socket.IPV6_V6ONLY, 1)
        sock.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
        sock.bind(("::1", port))
        sock.listen()
        v6 = ThreadingHTTPServer(("::1", port), Handler, bind_and_activate=False)
        v6.socket = sock
        threading.Thread(target=v6.serve_forever, daemon=True).start()
    except OSError:
        pass
    httpd.serve_forever()


if __name__ == "__main__":
    serve()
