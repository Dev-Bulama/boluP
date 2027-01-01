"""Development-only. Builds tiny fonts containing a single Naira sign, drawn from each typeface's own N
plus two crossbars, because neither typeface ships U+20A6. Renamed to respect the OFL."""
import sys
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools import subset
base = 'node_modules/@fontsource-variable/'
def build(src, axes, out, fam, bar):
    f = instantiateVariableFont(TTFont(base + src), axes)
    n = f.getBestCmap()[ord('N')]
    w, _ = f['hmtx'][n]; h = f['OS/2'].sCapHeight or 700
    pen = TTGlyphPen(None); rec = DecomposingRecordingPen(f.getGlyphSet()); f.getGlyphSet()[n].draw(rec); rec.replay(pen)
    for c in (0.40, 0.60):
        y = h * c; t = bar * h / 2; x0, x1 = w * -0.02, w * 1.02
        pen.moveTo((int(x0), int(y - t))); pen.lineTo((int(x0), int(y + t))); pen.lineTo((int(x1), int(y + t))); pen.lineTo((int(x1), int(y - t))); pen.closePath()
    f['glyf'][n] = pen.glyph()
    for t in f['cmap'].tables:
        if t.isUnicode(): t.cmap[0x20A6] = n
    o = subset.Options(); o.layout_features = []; o.name_IDs = []; o.flavor = 'woff2'; o.hinting = False
    s = subset.Subsetter(o); s.populate(unicodes=[0x20A6]); s.subset(f)
    f.flavor = 'woff2'; f.save('public/fonts/' + out); print(out)
hk = 'hanken-grotesk/files/hanken-grotesk-latin-wght-normal.woff2'
build(hk, {'wght': 450}, 'naira-text.woff2', 'Bolupona Naira', 0.075)
build(hk, {'wght': 700}, 'naira-text-bold.woff2', 'Bolupona Naira', 0.095)
build('league-gothic/files/league-gothic-latin-wdth-normal.woff2', {'wdth': 100}, 'naira-display.woff2', 'Bolupona Naira Display', 0.07)
