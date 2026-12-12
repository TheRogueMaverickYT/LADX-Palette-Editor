#!/usr/bin/env python3
"""Inline shared/saves.js into every page between the CC markers, so each page works on its own offline."""
import pathlib, re
root = pathlib.Path(__file__).resolve().parent.parent
PAGES = ['index.html', 'ladx/editor/index.html', 'ladx/tracker/index.html']
src = (root / 'shared' / 'saves.js').read_text()
block = '<script id="cc">/* CC:BEGIN — generated from shared/saves.js by tools/sync-saves.py */\n' + src.replace('</script', '<\\/script') + '\n/* CC:END */</script>'
pat = re.compile(r'<script id="cc">/\* CC:BEGIN.*?/\* CC:END \*/</script>', re.S)
for page in PAGES:
    p = root / page; s = p.read_text()
    if not pat.search(s):
        raise SystemExit(f'{page}: no CC markers found')
    p.write_text(pat.sub(lambda m: block, s)); print('synced', page)
