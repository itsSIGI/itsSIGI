#!/usr/bin/env python3
"""
Chroma Dino Contribution Matrix Renderer:
Fetches real GitHub contribution calendar for `itsSIGI` (or loads cached JSON when offline),
and generates `assets/contributions.gif` (1200x216, 28-frame animated pixel patrol) + `assets/contributions.png`.
Runs both locally and daily via GitHub Actions (.github/workflows/update-contributions.yml).
"""

from __future__ import annotations
import datetime as dt
import json
import math
import os
import re
import urllib.request
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

REPO_ROOT = Path(__file__).resolve().parents[2]
ASSETS_DIR = REPO_ROOT / "assets"
SILKSCREEN_TTF = REPO_ROOT / "site" / "fonts" / "Silkscreen-Regular.ttf"
ASSETS_DIR.mkdir(parents=True, exist_ok=True)

FRAMES = 28

# Chroma Dino Dopamine Heatmap Palette (0 = empty .. 4 = max energy)
LEVEL_COLORS = {
    0: "#1E193D",
    1: "#4A36B0",
    2: "#1FE5FF",
    3: "#22DF9A",
    4: "#FFE033",
}

DINO_PAL = {
    "P": "#FF3D8B",
    "p": "#FF85B8",
    "Y": "#FFE033",
    "y": "#F5AE18",
    "C": "#1FE5FF",
    "c": "#B8FCFF",
    "H": "#85FFD2",
    "G": "#22DF9A",
    "S": "#11A670",
    "E": "#161326",
    "W": "#FFFFFF",
}

# Bubble Chroma Dino (20x18) for right-hand Energy Readout Stage!
BUBBLE_DINO = [
    "..............CCCC..",
    ".........pP..CcWWCC.",
    "........PPP..CWWWWC.",
    "......YY.HHHHCpPPCC.",
    ".....YYYHGGGGGCCCC..",
    "....CC.HGGGEWGGGEWG.",
    "...CCC.HGGGEEGGGEEG.",
    ".......HGGGGGGGGPG..",
    "......SHGGGGGGGGGGS.",
    ".....SSHGGGGYYYYYGS.",
    "...cC..GGGGGYYYYYYS.",
    "..CCC.SGGGGyYYYYYYG.",
    ".....SSGGGGYYYYYYGS.",
    "...SSSGGGGGGyyyyGGS.",
    "..SSGGGGGGGGGGGGGS..",
    "..SSGGGGGGGGGGGGS...",
    "...SSSGGG....GGG....",
    "......GGW....GGW....",
]


def hex_rgba(h: str, alpha: int = 255) -> tuple[int, int, int, int]:
    h = h.lstrip("#")
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), alpha)


def px(img: Image.Image, x: int, y: int, color: str, alpha: int = 255) -> None:
    if 0 <= x < img.width and 0 <= y < img.height:
        if alpha >= 255:
            img.putpixel((x, y), hex_rgba(color))
        elif alpha > 0:
            bg = img.getpixel((x, y))
            r, g, b, _ = hex_rgba(color)
            a = alpha / 255.0
            img.putpixel(
                (x, y),
                (
                    int(bg[0] * (1 - a) + r * a),
                    int(bg[1] * (1 - a) + g * a),
                    int(bg[2] * (1 - a) + b * a),
                    255,
                ),
            )


def fill_rect(img: Image.Image, x: int, y: int, w: int, h: int, color: str, alpha: int = 255) -> None:
    for py_i in range(y, y + h):
        for px_i in range(x, x + w):
            px(img, px_i, py_i, color, alpha)


def stroke_rect(img: Image.Image, x: int, y: int, w: int, h: int, color: str) -> None:
    fill_rect(img, x, y, w, 1, color)
    fill_rect(img, x, y + h - 1, w, 1, color)
    fill_rect(img, x, y, 1, h, color)
    fill_rect(img, x + w - 1, y, 1, h, color)


def put_grid(img: Image.Image, ox: int, oy: int, rows: list[str], palette: dict[str, str], flip_x: bool = False) -> None:
    for ry, row in enumerate(rows):
        line = row[::-1] if flip_x else row
        for rx, ch in enumerate(line):
            if ch != "." and ch in palette:
                px(img, ox + rx, oy + ry, palette[ch])


def fetch_contributions(username: str = "itsSIGI", fallback_json: str | None = None) -> tuple[int, dict[tuple[int, int], int], int]:
    """Returns (total_contributions, {(col, row): level}, num_cols)."""
    html = ""
    if fallback_json and os.path.exists(fallback_json):
        data = json.loads(Path(fallback_json).read_text(encoding="utf-8"))
        heading = data.get("contribHeading", "")
        m = re.search(r"([\d,]+)\s+contributions", heading)
        total = int(m.group(1).replace(",", "")) if m else 0
        grid: dict[tuple[int, int], int] = {}
        max_col = 52
        for c in data.get("cells", []):
            d_str = c.get("date")
            if not d_str:
                continue
            d_obj = dt.date.fromisoformat(d_str)
            row = (d_obj.weekday() + 1) % 7  # Sun=0 .. Sat=6
            col = int(c.get("ix", 0))
            max_col = max(max_col, col)
            grid[(col, row)] = int(c.get("level", 0))
        return total, grid, max_col + 1

    url = f"https://github.com/users/{username}/contributions"
    req = urllib.request.Request(url, headers={"User-Agent": "itsSIGI-chroma-matrix/1.0"})
    with urllib.request.urlopen(req, timeout=15) as resp:
        html = resp.read().decode("utf-8", errors="ignore")

    m_total = re.search(r"([\d,]+)\s+contributions\s+in\s+the\s+last\s+year", html)
    total = int(m_total.group(1).replace(",", "")) if m_total else 0

    tag_re = re.compile(r"<td\b[^>]*data-date=\"(\d{4}-\d{2}-\d{2})\"[^>]*>", re.IGNORECASE)
    lvl_re = re.compile(r"data-level=\"(\d)\"")
    ix_re = re.compile(r"data-ix=\"(\d+)\"")

    dated_cells: list[tuple[dt.date, int, int | None]] = []
    for m in tag_re.finditer(html):
        tag = m.group(0)
        d_obj = dt.date.fromisoformat(m.group(1))
        ml = lvl_re.search(tag)
        mi = ix_re.search(tag)
        lvl = int(ml.group(1)) if ml else 0
        ix = int(mi.group(1)) if mi else None
        dated_cells.append((d_obj, lvl, ix))

    dated_cells.sort(key=lambda x: x[0])
    if not dated_cells:
        return 0, {}, 53

    first_sun = dated_cells[0][0] - dt.timedelta(days=(dated_cells[0][0].weekday() + 1) % 7)
    grid = {}
    max_col = 52
    for d_obj, lvl, ix in dated_cells:
        row = (d_obj.weekday() + 1) % 7
        col = ix if ix is not None else ((d_obj - first_sun).days // 7)
        max_col = max(max_col, col)
        grid[(col, row)] = lvl

    return total, grid, max_col + 1


def build_patrol_route(grid: dict[tuple[int, int], int], num_cols: int, steps: int = FRAMES) -> list[tuple[int, int]]:
    """Builds a smooth closed or sweeping patrol path visiting real active commit cells!"""
    active = sorted([pos for pos, lvl in grid.items() if lvl >= 1], key=lambda x: (x[0], x[1]))
    if not active:
        return [(c * 2 % num_cols, 3) for c in range(steps)]

    # Pick anchor waypoints across the densest recent/mid commit clusters so runner visits real commits
    recent_active = [p for p in active if p[0] >= max(0, num_cols - 34)]
    pool = recent_active if len(recent_active) >= 8 else active
    waypoints = [pool[(i * len(pool)) // 7] for i in range(7)]
    waypoints.append(waypoints[0])

    path: list[tuple[int, int]] = []
    cx, cy = waypoints[0]
    for wx, wy in waypoints[1:]:
        while (cx, cy) != (wx, wy) and len(path) < steps * 3:
            path.append((cx, cy))
            if cx != wx:
                cx += 1 if wx > cx else -1
            elif cy != wy:
                cy += 1 if wy > cy else -1

    if len(path) < steps:
        while len(path) < steps:
            path.extend(path[: max(1, steps - len(path))])
    # Downsample smoothly to exact `steps` frames
    return [path[(i * len(path)) // steps] for i in range(steps)]


def render_matrix_frame(
    f: int,
    total_commits: int,
    grid: dict[tuple[int, int], int],
    num_cols: int,
    route: list[tuple[int, int]],
) -> Image.Image:
    # 300x54 native pixel canvas -> 4x NEAREST -> 1200x216
    W, H = 300, 54
    p = Image.new("RGBA", (W, H), hex_rgba("#15122B"))
    stroke_rect(p, 0, 0, W, H, "#3E3473")
    stroke_rect(p, 1, 1, W - 2, H - 2, "#241E47")

    # Right summary divider (x=236 -> 944px)
    fill_rect(p, 236, 6, 1, H - 12, "#322A5E")

    # Legend swatches on top-right of matrix zone (x=185..215, y=5..7)
    for lvl in range(5):
        fill_rect(p, 193 + lvl * 5, 5, 3, 3, LEVEL_COLORS[lvl])

    # Heatmap Grid: 53 cols x 7 rows at ox=16, oy=16 (each cell 3x3 px, 1px gap -> pitch 4)
    # 53 * 4 = 212px wide -> x=16..227 (cleanly left of divider x=236!)
    ox, oy = 16, 16
    radar_col = int((f / FRAMES) * (num_cols + 6)) - 3

    # Visited cells along route up to frame f glow boosted!
    head_pos = route[f % len(route)]
    trail = [route[(f - k) % len(route)] for k in range(1, 5)]

    for col in range(num_cols):
        for row in range(7):
            if (col, row) not in grid:
                continue
            lvl = grid[(col, row)]
            gx = ox + col * 4
            gy = oy + row * 4
            base_col = LEVEL_COLORS.get(lvl, "#1E193D")
            fill_rect(p, gx, gy, 3, 3, base_col)

            # Subtle radar wave highlight sweeping across active commit cells!
            if lvl >= 1 and abs(col - radar_col) <= 1:
                px(p, gx + 1, gy + 1, "#FFFFFF" if lvl >= 2 else "#85FFD2")

    # Draw glowing rainbow pixel trail behind Mini Dino Runner
    trail_cols = ["#85FFD2", "#1FE5FF", "#6E52FF", "#FF3D8B"]
    for t_idx, (tc, tr) in enumerate(trail):
        tx, ty = ox + tc * 4, oy + tr * 4
        fill_rect(p, tx, ty, 3, 3, trail_cols[t_idx], alpha=210 - t_idx * 35)

    # Draw Mini Dino Runner head + eating spark if standing on an active commit cell!
    hc, hr = head_pos
    hx, hy = ox + hc * 4, oy + hr * 4
    fill_rect(p, hx, hy, 3, 3, "#22DF9A")
    px(p, hx + 1, hy - 1, "#FF3D8B")  # Tiny pink dino crest!
    px(p, hx, hy, "#FFE033")          # Tiny yellow dino spark!
    px(p, hx + 2, hy + 1, "#FFFFFF")  # Eye glint!

    if grid.get(head_pos, 0) >= 1:
        # Munching energy spark burst!
        for dx, dy, sc in [(-2, 1, "#FFE033"), (4, 1, "#1FE5FF"), (1, -2, "#FF5D8F"), (1, 4, "#85FFD2")]:
            px(p, hx + dx, hy + dy, sc)

    # Right Stage (x=240..295): Bouncing Bubble Chroma Dino + Charging Energy Meter!
    bob = -1 if (f % 6 in (2, 3)) else 0
    rows_bub = list(BUBBLE_DINO)
    if f in (9, 10, 23):
        rows_bub[5] = "....CC.HGGGGGGGGGGG."
    put_grid(p, 274, 13 + bob, rows_bub, DINO_PAL, flip_x=True)

    # Animated floating mini bubbles rising cleanly in open gap (x=267..269, y=9..15)
    b_age = f % 7
    px(p, 268 - (b_age % 2), 15 - b_age, "#1FE5FF" if b_age < 5 else "#FFE033")

    # Segmented Pixel Energy Meter at bottom-right (x=242..293, y=42..46)
    fill_rect(p, 242, 42, 50, 5, "#1E193D")
    stroke_rect(p, 242, 42, 50, 5, "#3E3473")
    seg_count = 8
    filled_segs = 5 + ((f // 4) % 4)  # pulses 5..8 segments
    seg_cols = ["#5536F5", "#5536F5", "#1FE5FF", "#1FE5FF", "#22DF9A", "#22DF9A", "#FFE033", "#FF3D8B"]
    for si in range(filled_segs):
        fill_rect(p, 244 + si * 6, 43, 4, 3, seg_cols[si])

    # Scale 4x NEAREST -> 1200x216 and overlay pure 1-bit Silkscreen 16px labels
    hd = p.resize((1200, 216), Image.Resampling.NEAREST)
    d = ImageDraw.Draw(hd)
    d.fontmode = "1"
    f_silk = ImageFont.truetype(str(SILKSCREEN_TTF), 16)

    d.text((30, 18), "04", font=f_silk, fill=hex_rgba("#22DF9A"))
    d.text((64, 18), "/ ACTIVITY LOG", font=f_silk, fill=hex_rgba("#F4F2FF"))
    d.text((246, 18), f"// {total_commits} CONTRIBUTIONS", font=f_silk, fill=hex_rgba("#ABA2D6"))

    d.text((718, 18), "LESS", font=f_silk, fill=hex_rgba("#8D82C4"))
    d.text((876, 18), "MORE", font=f_silk, fill=hex_rgba("#8D82C4"))

    # Day row labels aligned with row 1 (Mon), row 3 (Wed), row 5 (Fri)
    # Row y in HD = (16 + row * 4) * 4 = 64 + row * 16
    d.text((30, 76), "M", font=f_silk, fill=hex_rgba("#7E74B2"))
    d.text((30, 108), "W", font=f_silk, fill=hex_rgba("#7E74B2"))
    d.text((30, 140), "F", font=f_silk, fill=hex_rgba("#7E74B2"))

    # Right stage readout copy
    d.text((968, 18), "DINO PATROL", font=f_silk, fill=hex_rgba("#FFE033"))
    active_days = sum(1 for v in grid.values() if v >= 1)
    d.text((968, 72), f"{active_days}D", font=f_silk, fill=hex_rgba("#85FFD2"))
    d.text((968, 96), "ACTIVE", font=f_silk, fill=hex_rgba("#B6AEDB"))
    d.text((968, 144), "CORE SYNC", font=f_silk, fill=hex_rgba("#8D82C4"))

    return hd


def main() -> None:
    fallback = os.environ.get("CONTRIB_FALLBACK_JSON")
    total, grid, num_cols = fetch_contributions("itsSIGI", fallback_json=fallback)
    route = build_patrol_route(grid, num_cols, steps=FRAMES)

    frames_rgba = [render_matrix_frame(i, total, grid, num_cols, route) for i in range(FRAMES)]
    frames_p = [
        f.convert("RGB").quantize(colors=64, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE)
        for f in frames_rgba
    ]
    gif_out = ASSETS_DIR / "contributions.gif"
    frames_p[0].save(
        gif_out,
        save_all=True,
        append_images=frames_p[1:],
        duration=[95] * len(frames_p),
        loop=0,
        optimize=True,
    )
    png_out = ASSETS_DIR / "contributions.png"
    frames_rgba[6].save(png_out, optimize=True)
    print(f"Rendered {gif_out.name} ({gif_out.stat().st_size / 1024:.1f} KB) & {png_out.name} from {total} real contributions across {num_cols} weeks.")


if __name__ == "__main__":
    main()
