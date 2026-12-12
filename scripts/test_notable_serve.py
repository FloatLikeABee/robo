#!/usr/bin/env python3
"""Notable serves a three-pane notebook and writes the same bytes it saves."""
import tempfile
import threading
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

import notable_serve


def main():
    tmp = Path(tempfile.mkdtemp())
    notable_serve.DATA = tmp
    notable_serve.TUTORIAL = Path(__file__).resolve().parents[1] / "notable" / "resources" / "tutorial" / "notes"
    notable_serve.RENDERER = Path(__file__).resolve().parents[1] / "notable" / "src" / "renderer" / "index.html"
    httpd = notable_serve.ThreadingHTTPServer(("127.0.0.1", 0), notable_serve.Handler)
    port = httpd.server_address[1]
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    base = f"http://127.0.0.1:{port}"
    with urllib.request.urlopen(base + "/") as res:
        page = res.read().decode()
    assert (tmp / "Welcome to Notable.md").is_file()
    for label in ("All Notes", "Notebooks", "Tags", 'aria-label="Search"', "Welcome to Notable"):
        assert label in page, label
    for color in ("#11151B", "#65D6C4", "#83B9FF"):
        assert color in page
    body = b"---\ntitle: Hello Title\n---\n\n# Hello Title\n\nfrom notable\n"
    req = urllib.request.Request(base + "/api/notes/hello.md", data=body, method="PUT")
    with urllib.request.urlopen(req) as res:
        assert res.status == 204
    assert (tmp / "hello.md").read_bytes() == body
    with urllib.request.urlopen(base + "/?note=" + urllib.parse.quote("hello.md")) as res:
        rendered = res.read().decode()
    assert "<h1>Hello Title</h1>" in rendered
    assert 'aria-label="Markdown"' in rendered
    assert "notable-preview" in rendered
    assert "tool-edit" not in rendered
    sample = notable_serve.render_md("# Hello Title\n\n- item\n\n```\ncode\n```\n")
    assert "<h1>Hello Title</h1>" in sample
    assert "<li>item</li>" in sample
    assert "<pre><code>code</code></pre>" in sample
    assert "```" not in sample
    bad = urllib.request.Request(base + "/api/notes/..%2Fescape.md", data=b"no", method="PUT")
    try:
        urllib.request.urlopen(bad)
        raise SystemExit("path escape was accepted")
    except urllib.error.HTTPError as err:
        assert err.code == 400
    httpd.shutdown()
    print("ok")


if __name__ == "__main__":
    main()
