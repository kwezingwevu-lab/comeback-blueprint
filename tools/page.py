#!/usr/bin/env python3
"""Builds the one file the app's claude.ai page holds: the viewer's wrapper, then dist/artifact.html
with a one-line search description after its title. It publishes nothing.
  python3 tools/page.py <dist/artifact.html> <out.html>      prints the size and SHA-256 to check the page against."""
import hashlib, sys
HEAD = ('<!doctype html><html><head><meta charset=utf8><meta name=viewport content="width=device-width,initial-scale=1,viewport-fit=cover">'
 '<style>:root{color-scheme:light;box-sizing:border-box;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}'
 'html{scroll-padding-top:env(safe-area-inset-top,0px)}body{margin:0;padding:0;font:14px -apple-system,BlinkMacSystemFont,sans-serif;background:#fff;color:#000}'
 'img{max-width:100%}[hidden]:not([hidden=until-found i]){display:none!important}</style></head><body>\n')
TAIL = '\n</body></html>'
TITLE = '<title>The Comeback Blueprint</title>\n'
DESC = ('<meta name="claude:search" content="The Comeback Blueprint is a single-page training app for a hybrid plan of lifting and running. '
 'A person follows a dated week of sessions, logs sets, runs, weigh-ins and tape measurements, and reads fuel, supplement and roadmap guidance. '
 'It is a phone-width app with eight tabs, charts and a 3D muscle figure. Also a workout log, gym tracker or training planner.">\n')
def page(app):
    assert app.startswith(TITLE) and 'claude:search' not in app
    return HEAD + TITLE + DESC + app[len(TITLE):] + TAIL
if __name__ == '__main__':
    b = page(open(sys.argv[1], encoding='utf8', newline='').read()).encode('utf8')
    open(sys.argv[2], 'wb').write(b)
    print(len(b), hashlib.sha256(b).hexdigest())
