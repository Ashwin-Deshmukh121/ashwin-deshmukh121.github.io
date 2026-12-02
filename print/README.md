# Printable scorebook

Python scripts (ReportLab) that draw the paper scorebook the website is built around.

| Script | Draws |
| --- | --- |
| `game_pages.py` | One game spread: left page (team block left) and right page (mirrored header), with binding margins |
| `single_sheet.py` | One unscaled sheet; the guide uses it for its numbered map |
| `guide_page.py` | "Filling In the Sheet, Step by Step" with the numbered map and worked example |
| `front_back_pages.py` | Title page, season record (page 1) and roster + season totals (last page) |
| `build_book.py` | Runs all of the above and assembles the 24-page book |

```sh
pip install reportlab pypdf
python3 print/build_book.py   # → print/out/Basketball_Scorebook_complete.pdf
```

Layout facts the website depends on: 5 periods plus OT; team fouls are two rows
of boxes per period (1-5, then 6-10) with the 5th bold; five time-out boxes, the
5th (shaded) for overtime only; running score 1-90; POB strip of 2 x 10 boxes
(team | time left); period score boxes after the 1st, 2nd, halftime (3rd), 4th
and final.

`out/` is generated and not committed, except the finished book in
`Basketball_Scorebook_complete.pdf` at this folder's top level.
