from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import letter, landscape

PW, PH = landscape(letter)
OUTER, BIND = 27, 54
B, R = "Helvetica-Bold", "Helvetica"
SHADE = 0.90


def frame(bind_left):
    """returns x0, x1, y0, y1 of the usable area"""
    x0 = BIND if bind_left else OUTER
    x1 = PW - (OUTER if bind_left else BIND)
    return x0, x1, 36, PH - 36


def dotted(c, x0, x1, y):
    c.setDash([0.6, 3.2], 0); c.setLineWidth(0.8); c.setLineCap(1)
    c.line(x0, y, x1, y)
    c.setDash(); c.setLineCap(0)


def box(c, x, y, w, h, fill=None, lw=0.6):
    c.setLineWidth(lw)
    if fill is not None:
        c.setFillGray(fill); c.rect(x, y, w, h, stroke=1, fill=1); c.setFillGray(0)
    else:
        c.rect(x, y, w, h, stroke=1, fill=0)


def ctext(c, x, y, w, h, s, size=8, font=B):
    c.setFont(font, size)
    c.drawCentredString(x + w / 2, y + h / 2 - size * 0.35, s)


def basketball(c, cx, cy, r):
    c.setLineWidth(3); c.circle(cx, cy, r)
    c.setLineWidth(2.2)
    c.line(cx - r, cy, cx + r, cy)
    c.line(cx, cy - r, cx, cy + r)
    p = c.beginPath()
    p.moveTo(cx - 0.70 * r, cy + 0.71 * r)
    p.curveTo(cx - 0.30 * r, cy + 0.35 * r, cx - 0.30 * r, cy - 0.35 * r, cx - 0.70 * r, cy - 0.71 * r)
    p.moveTo(cx + 0.70 * r, cy + 0.71 * r)
    p.curveTo(cx + 0.30 * r, cy + 0.35 * r, cx + 0.30 * r, cy - 0.35 * r, cx + 0.70 * r, cy - 0.71 * r)
    c.drawPath(p, stroke=1, fill=0)


# ---------------------------------------------------------------- title
def title_page(c):
    x0, x1, y0, y1 = frame(bind_left=True)
    w = x1 - x0
    c.setLineWidth(2.5); c.rect(x0, y0, w, y1 - y0)
    c.setLineWidth(0.8); c.rect(x0 + 6, y0 + 6, w - 12, y1 - y0 - 12)

    basketball(c, x0 + 150, y1 - 165, 85)
    tx = x0 + 275
    c.setFont(B, 46); c.drawString(tx, y1 - 140, "BASKETBALL")
    c.setFont(B, 46); c.drawString(tx, y1 - 192, "SCOREBOOK")
    c.setLineWidth(2); c.line(tx, y1 - 208, x1 - 40, y1 - 208)
    c.setFont(R, 13); c.drawString(tx, y1 - 228, "Ten games  •  one two-page spread per game")

    # contents
    cy = y1 - 300
    c.setFont(B, 13); c.drawString(x0 + 50, cy, "Inside")
    items = [("Page 1", "Season record: results, overall and conference won-lost"),
             ("Page 2", "How to keep the scorebook: step-by-step instructions with a numbered map"),
             ("Pages 3–22", "Score sheets for 10 games, one team on each facing page"),
             ("Last page", "Team roster, season totals for each player, contacts and notes")]
    c.setFont(R, 11)
    for i, (a, b) in enumerate(items):
        yy = cy - 22 - i * 19
        c.setFont(B, 11); c.drawString(x0 + 62, yy, a)
        c.setFont(R, 11); c.drawString(x0 + 150, yy, b)

    # ownership fields
    fy = y0 + 95
    fields = [("TEAM", x0 + 50, x0 + 360), ("SEASON", x0 + 390, x1 - 50)]
    for lab, a, b in fields:
        c.setFont(B, 10); c.drawString(a, fy, lab)
        c.setLineWidth(0.8); c.line(a + c.stringWidth(lab, B, 10) + 6, fy - 2, b, fy - 2)
    fy -= 32
    c.setFont(B, 10); c.drawString(x0 + 50, fy, "PROPERTY OF")
    c.line(x0 + 135, fy - 2, x1 - 50, fy - 2)
    c.setFont(R, 7)
    c.drawString(x0 + 140, fy - 11, "Name")
    c.drawString(x0 + 390, fy - 11, "Phone / email")
    c.showPage()


# ---------------------------------------------------------------- page 1: season record
def season_page(c):
    x0, x1, y0, y1 = frame(bind_left=False)
    w = x1 - x0
    c.setFont(B, 18); c.drawCentredString(x0 + w / 2, y1 - 14, "SEASON RECORD")
    c.setFont(R, 8); c.drawString(x0, y1 - 12, "1")
    # team / season / coach line
    ly = y1 - 44
    parts = [("TEAM", 0, 0.42), ("SEASON", 0.45, 0.66), ("COACH", 0.69, 1.0)]
    for lab, a, b in parts:
        xa, xb = x0 + a * w, x0 + b * w
        c.setFont(B, 9); c.drawString(xa, ly, lab)
        c.setLineWidth(0.7); c.line(xa + c.stringWidth(lab, B, 9) + 5, ly - 2, xb, ly - 2)

    cols = [("GAME", 34), ("DATE", 52), ("OPPONENT", 0), ("HOME /\nAWAY", 44), ("CONF.\nGAME?", 40),
            ("OUR\nSCORE", 44), ("OPP.\nSCORE", 44), ("W / L", 36),
            ("SEASON\nW–L", 56), ("CONF.\nW–L", 56), ("NOTES", 120)]
    fixed = sum(cw for _, cw in cols)
    cols = [(n, cw if cw else w - fixed) for n, cw in cols]
    top = ly - 18
    hh = 28
    rh = 33
    x = x0
    for n, cw in cols:
        box(c, x, top - hh, cw, hh, fill=SHADE)
        lines = n.split("\n")
        c.setFont(B, 7.5)
        for k, s in enumerate(lines):
            c.drawCentredString(x + cw / 2, top - hh / 2 + (len(lines) - 1) * 4.5 - k * 9 - 2.6, s)
        x += cw
    for r in range(10):
        ry = top - hh - (r + 1) * rh
        x = x0
        for i, (n, cw) in enumerate(cols):
            box(c, x, ry, cw, rh)
            if i == 0:
                ctext(c, x, ry, cw, rh, str(r + 1), 12)
            if n.startswith("HOME"):
                c.setFont(R, 8); c.setFillGray(0.4)
                c.drawCentredString(x + cw / 2, ry + rh / 2 - 3, "H   /   A")
                c.setFillGray(0)
            if n.startswith("CONF.\nGAME"):
                c.setFont(R, 8); c.setFillGray(0.4)
                c.drawCentredString(x + cw / 2, ry + rh / 2 - 3, "Y   /   N")
                c.setFillGray(0)
            x += cw
    # totals row
    ty = top - hh - 10 * rh - 30
    lab_w = sum(cw for _, cw in cols[:5])
    box(c, x0, ty, lab_w, 30, fill=SHADE, lw=1.2)
    ctext(c, x0, ty, lab_w, 30, "FINAL SEASON RECORD", 10)
    x = x0 + lab_w
    for n, cw in cols[5:]:
        box(c, x, ty, cw, 30, lw=1.2)
        x += cw
    c.setLineWidth(1.4); c.rect(x0, ty, w, top - ty)
    c.setFont(R, 8)
    c.drawString(x0, ty - 16, "Update after every game: carry the season and conference won–lost forward one row at a time "
                 "(for example 3–1, then 4–1).")
    c.showPage()


# ---------------------------------------------------------------- last page: roster + season totals
def roster_page(c):
    x0, x1, y0, y1 = frame(bind_left=False)
    w = x1 - x0
    c.setFont(B, 14); c.drawCentredString(x0 + w / 2, y1 - 12, "TEAM ROSTER AND SEASON TOTALS")
    roster = [("PLAYER", 0), ("HOME", 30), ("AWAY", 30), ("POS.", 30), ("GRADE", 32)]
    totals = [("GAMES\nPLAYED", 36), ("PERIODS\nPLAYED", 40), ("FOULS", 36), ("TECHS", 34),
              ("2-PT\nFG", 38), ("3-PT\nFG", 38), ("FTA", 36), ("FTM", 36), ("FT %", 38), ("TOTAL\nPTS", 42)]
    fixed = sum(cw for _, cw in roster + totals)
    roster = [(n, cw if cw else w - fixed) for n, cw in roster]
    cols = roster + totals
    top = y1 - 24
    g, hh = 13, 22          # group header, column header
    rh = 17.5
    nrows = 15

    def label(x, y, cw, h, n, size=6.8):
        ls = n.split("\n")
        c.setFont(B, size)
        for k, t in enumerate(ls):
            c.drawCentredString(x + cw / 2, y + h / 2 + (len(ls) - 1) * 3.8 - k * 7.6 - size * 0.35, t)

    x = x0
    for n, cw in cols:
        if n in ("HOME", "AWAY") or (n, cw) in totals:
            box(c, x, top - g - hh, cw, hh, fill=SHADE); label(x, top - g - hh, cw, hh, n)
        else:
            box(c, x, top - g - hh, cw, g + hh, fill=SHADE); label(x, top - g - hh, cw, g + hh, n, 7.5)
        x += cw
    jx = x0 + roster[0][1]
    box(c, jx, top - g, 60, g, fill=SHADE); ctext(c, jx, top - g, 60, g, "JERSEY NO.", 6.8)
    tx = x0 + sum(cw for _, cw in roster)
    tw = sum(cw for _, cw in totals)
    box(c, tx, top - g, tw, g, fill=0.75); ctext(c, tx, top - g, tw, g, "SEASON TOTALS", 8)

    body_top = top - g - hh
    for r in range(nrows + 1):
        ry = body_top - (r + 1) * rh
        x = x0
        for i, (n, cw) in enumerate(cols):
            if r == nrows and i < len(roster):
                pass
            else:
                if r % 2 == 1 and r < nrows:
                    c.setFillGray(0.96); c.rect(x, ry, cw, rh, stroke=0, fill=1); c.setFillGray(0)
                box(c, x, ry, cw, rh, lw=1.2 if r == nrows else 0.6)
            x += cw
        if r == nrows:
            rw = sum(cw for _, cw in roster)
            box(c, x0, ry, rw, rh, fill=SHADE, lw=1.2); ctext(c, x0, ry, rw, rh, "TEAM TOTALS", 9)
    tbot = body_top - (nrows + 1) * rh
    c.setLineWidth(1.4); c.rect(x0, tbot, w, top - tbot)
    c.line(tx, tbot, tx, top)
    c.setFont(R, 7.5)
    c.drawString(x0, tbot - 11, "Add each player's line from every game's scoring summary. FT % = FTM \u00f7 FTA.  "
                 "Total pts = (2-pt FG \u00d7 2) + (3-pt FG \u00d7 3) + FTM.  Team total pts must equal the sum of all final scores.")

    # useful information + notes
    lw = w * 0.56
    btop = tbot - 34
    c.setFont(B, 11); c.drawString(x0, btop + 4, "USEFUL INFORMATION")
    labels = ["Athletic Director", "School Office", "Head Coach", "Assistant Coach",
              "Officials / Assignor", "Backup Scorekeeper"]
    c.setLineWidth(1.0); c.rect(x0, y0, lw, btop - y0)
    lh = (btop - y0) / len(labels)
    for i, lab in enumerate(labels):
        yy = btop - (i + 1) * lh + lh * 0.3
        c.setFont(R, 8.5); c.drawString(x0 + 6, yy + 1, lab)
        dotted(c, x0 + 8 + c.stringWidth(lab, R, 8.5), x0 + lw - 8, yy)
    nx0 = x0 + lw + 20
    c.setFont(B, 11); c.drawString(nx0, btop + 4, "NOTES")
    yy = btop - 16
    while yy > y0 + 2:
        dotted(c, nx0, x1, yy)
        yy -= 17
    c.showPage()


import os
OUT_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out')
os.makedirs(OUT_DIR, exist_ok=True)

if __name__ == "__main__":
    for name, fn in [("title_page.pdf", title_page), ("season_record.pdf", season_page), ("roster_page.pdf", roster_page)]:
        cv = canvas.Canvas(os.path.join(OUT_DIR, name), pagesize=(PW, PH))
        fn(cv)
        cv.save()
