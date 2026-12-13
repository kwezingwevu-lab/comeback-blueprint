#!/usr/bin/env python3
"""Inject src/app_full.js into src/blueprint.html -> dist/ComebackBlueprint.html (single-file app)."""
import pathlib
import shutil
root=pathlib.Path(__file__).parent
shell=(root/'src/blueprint.html').read_text(encoding='utf-8')
js=(root/'src/app_full.js').read_text(encoding='utf-8')
MARK='/* APP LOGIC LOADED SEPARATELY BELOW */'
assert shell.count(MARK)==1, 'shell placeholder missing or duplicated'
out=shell.replace(MARK,js)
dist=root/'dist'
dist.mkdir(exist_ok=True)
(dist/'ComebackBlueprint.html').write_text(out,encoding='utf-8')

site=dist/'site'
site.mkdir(exist_ok=True)
assert out.count('</head>')==1 and out.count('</body>')==1, 'unexpected HTML shell'
hosted=out.replace('</head>','<link rel="manifest" href="./manifest.webmanifest">\n</head>')
hosted=hosted.replace('</body>','<script src="./pwa.js" defer></script>\n</body>')
(site/'index.html').write_text(hosted,encoding='utf-8')
(site/'manifest.webmanifest').write_text((root/'pwa/manifest.webmanifest').read_text(encoding='utf-8'),encoding='utf-8')
(site/'pwa.js').write_text((root/'pwa/register.js').read_text(encoding='utf-8'),encoding='utf-8')
(site/'sw.js').write_text((root/'pwa/sw.js').read_text(encoding='utf-8'),encoding='utf-8')
shutil.copytree(root/'pwa/icons',site/'icons',dirs_exist_ok=True)
print('built dist/ComebackBlueprint.html',len(out),'bytes')
print('built dist/site/index.html and PWA assets')
