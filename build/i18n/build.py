"""Builds task-matter-deploy/tm-i18n.js (English for the lab and app pages) from i18n.js + en.tsv + patterns.tsv.
   en.tsv: one line per Korean text, "Korean<TAB>English" (English may start with a space when it follows a bold word).
   patterns.tsv: "regex<TAB>replacement" for text with numbers or names in it; $1.. are translated again if they have an entry.
   Run:  python3 build/i18n/build.py"""
import json, pathlib
D = pathlib.Path(__file__).resolve().parent; OUT = D.parents[1] / 'task-matter-deploy' / 'tm-i18n.js'
def rows(n):
    for line in (D / n).read_text(encoding='utf-8').split('\n'):
        if line.strip() and not line.startswith('#'):
            k, v = line.split('\t', 1); yield k, v.replace('\\n', '\n')
d = dict(rows('en.tsv')); p = [list(r) for r in rows('patterns.tsv')]
js = (D / 'i18n.js').read_text(encoding='utf-8').replace('__DICT__', json.dumps(d, ensure_ascii=False)).replace('__PATTERNS__', json.dumps(p, ensure_ascii=False))
OUT.write_text(js, encoding='utf-8'); print('tm-i18n.js', len(d), 'lines', len(p), 'patterns', len(js), 'bytes')
