#!/usr/bin/env python3
"""Copy the front-end into a self-contained directory.

usage: build.py [--web <n>] <out_dir>

--web <n>   write <base href="/<n>/"> into index.html so the page also works when
             it is served from a sub-path like /<n> without the trailing slash
             (relative asset URLs would otherwise resolve against the site root).
             Leave it out when opening the result as file:// for tests.
"""
import re
import shutil
import sys
from pathlib import Path

FRONT = Path(__file__).resolve().parent.parent / 'frontend'


def main():
    args = sys.argv[1:]
    web = None
    if args and args[0] == '--web':
        web = int(args[1])
        args = args[2:]
    assert len(args) == 1, __doc__
    if web is not None:
        assert 1 <= web <= 9, __doc__
    out = Path(args[0])
    if out.exists():
        shutil.rmtree(out)
    shutil.copytree(FRONT, out)
    if web is not None:
        page = out / 'index.html'
        html = page.read_text()
        html, count = re.subn(r'<base href="/\d+/">', '', html, count=1)
        assert html.count('<head>') == 1
        page.write_text(html.replace('<head>', f'<head>\n<base href="/{web}/">', 1))
        assert count <= 1


if __name__ == '__main__':
    main()
