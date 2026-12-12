#!/usr/bin/env python3
"""Inline shared/saves.js into every page between the LXS markers, so each page works on its own offline."""
import pathlib, re
root = pathlib.Path(__file__).resolve().parent.parent
src = (root / 'shared' / 'saves.js').read_text()
block = '<script id="lxs">/* LXS:BEGIN — generated from shared/saves.js by tools/sync-saves.py */\n' + src.replace('</script', '<\\/script') + '\n/* LXS:END */</script>'
pat = re.compile(r'<script id="lxs">/\* LXS:BEGIN.*?/\* LXS:END \*/</script>', re.S)
for page in ['index.html', 'editor/index.html', 'tracker/index.html']:
    p = root / page; s = p.read_text()
    if not pat.search(s):
        raise SystemExit(f'{page}: no LXS markers found')
    p.write_text(pat.sub(lambda m: block, s)); print('synced', page)
