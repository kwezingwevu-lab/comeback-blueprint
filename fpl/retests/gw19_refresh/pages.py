# Turns the two predicted line-up pages, saved as text, into the two files retests/gw18_wildcard/xi_build.py reads.
#   GW_WORK=/tmp/gw19_refresh python retests/gw19_refresh/pages.py <fantasy football pundit page.md> <likelyxi page.md>
# The pages are saved by hand or by a fetch tool as markdown text; nothing here goes to the network. It prints each page's
# own stamp, and stops if a club is missing from either page or one club's section is stamped with another day than the
# page (a half-updated page would otherwise pass as today's).
import json, os, re, sys
WORK = os.environ.get('GW_WORK') or '/tmp/gw19_refresh'
if len(sys.argv) != 3: sys.exit('usage: pages.py <fantasy football pundit page.md> <likelyxi page.md>')
ffp_md = open(sys.argv[1], encoding='utf-8').read(); lxi_md = open(sys.argv[2], encoding='utf-8').read()
os.makedirs(os.path.join(WORK, 'pages'), exist_ok=True)

# Fantasy Football Pundit: one "## <Club> Predicted Lineup" section a club, two tables of "| player | pos | mins | start % |"
page = re.search(r'Page last updated\s*(\d{1,2} \w+ \d{4})', ffp_md)
secs = re.split(r'\n## (.+?) Predicted Lineup\n', ffp_md)
ffp = {}
for i in range(1, len(secs), 2):
    club, body = secs[i].strip(), secs[i + 1]
    rows = [[m.group(1), m.group(2), int(m.group(3)), int(m.group(4))] for m in re.finditer(r'^\| (.+?) \| ([A-Z]{2,4}) \| (\d+) \| (\d+)% \|$', body, flags=re.M)]
    upd = re.search(r'Updated\s*(\d{1,2} \w+ \d{4})', body)
    ffp[club] = {'rows': rows, 'updated': upd.group(1) if upd else None}
assert len(ffp) == 20, 'Fantasy Football Pundit: %d clubs, not 20' % len(ffp)
assert all(len(v['rows']) >= 11 for v in ffp.values()), 'a club with fewer than eleven rows: %s' % [k for k, v in ffp.items() if len(v['rows']) < 11]
stamps = sorted({v['updated'] for v in ffp.values()}, key=str)
assert page and stamps == [page.group(1)], 'Fantasy Football Pundit: page stamped %s, clubs stamped %s' % (page and page.group(1), stamps)
json.dump(ffp, open(os.path.join(WORK, 'pages', 'ffp_rows.json'), 'w'), ensure_ascii=False)

# LikelyXI: one "### [Club](...)" section a club; xi_build.py reads the markdown itself
lx = re.search(r'Updated (\w{3} \d{1,2} \w{3}, \d{2}:\d{2} GMT)', lxi_md)
gw = re.search(r'Gameweek (\d+)', lxi_md)
clubs = re.findall(r'\n### \[([^\]]+)\]', lxi_md)
assert len(set(clubs)) == 20, 'LikelyXI: %d clubs, not 20' % len(set(clubs))
assert lx, 'LikelyXI: no "Updated ..." stamp found'
json.dump({'markdown': lxi_md}, open(os.path.join(WORK, 'pages', 'lxi.json'), 'w'), ensure_ascii=False)
print('Fantasy Football Pundit: 20 clubs, %d rows, every section stamped %s' % (sum(len(v['rows']) for v in ffp.values()), page.group(1)))
print('LikelyXI: 20 clubs, gameweek %s, stamped %s%s' % (gw.group(1) if gw else '?', lx.group(1), ' (early forecast)' if 'Early forecast' in lxi_md else ''))
