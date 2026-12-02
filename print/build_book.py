"""Build the complete printable scorebook.

    pip install reportlab pypdf
    python3 print/build_book.py

Writes print/out/Basketball_Scorebook_complete.pdf (24 landscape letter pages):
title, season record (p.1), how-to guide with map (p.2), 10 game spreads
(pp.3-22: left page = our sheet, right page = mirrored sheet), roster and
season totals (last page). Print double-sided straight through, flip on short
edge; the wider margin is always on the bound edge.
"""
import os, subprocess, sys
from pypdf import PdfReader, PdfWriter

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'out')
GAMES = 10

for script in ['single_sheet.py', 'game_pages.py', 'guide_page.py', 'front_back_pages.py']:
    subprocess.run([sys.executable, os.path.join(HERE, script)], check=True, cwd=HERE)

page = lambda name, i=0: PdfReader(os.path.join(OUT, name)).pages[i]
writer = PdfWriter()
for p in [page('title_page.pdf'), page('season_record.pdf'), page('guide_page.pdf')]:
    writer.add_page(p)
for _ in range(GAMES):
    writer.add_page(page('game_pages.pdf', 0))
    writer.add_page(page('game_pages.pdf', 1))
writer.add_page(page('roster_page.pdf'))
writer.add_metadata({'/Title': 'Basketball Scorebook'})
dest = os.path.join(OUT, 'Basketball_Scorebook_complete.pdf')
with open(dest, 'wb') as f:
    writer.write(f)
print('wrote', dest, len(writer.pages), 'pages')
