"""Draws placeholder portraits (original art). To use final art, replace the files in
art/portraits/<name>/ keeping the same face names, and set "ext" in data/characters.json."""
import pathlib
ROOT = pathlib.Path(__file__).parent.parent / "art/portraits"

def eye(x, kind, iris, dark, flip):
    s = -1 if flip else 1
    if kind == "closed":
        return f'<path d="M{x-19} 178q19 13 38 0" fill="none" stroke="{dark}" stroke-width="5" stroke-linecap="round"/>'
    h = {"open": 23, "wide": 27, "narrow": 14, "sad": 20}[kind]
    r = {"open": 14, "wide": 10, "narrow": 12, "sad": 14}[kind]
    top = 178 - h
    return f'''<clipPath id="e{x}"><path d="M{x-21} 178Q{x-12*1} {top-6} {x} {top}Q{x+16} {top-2} {x+21} 178Q{x+14} {178+h*.75} {x} {178+h*.75}Q{x-14} {178+h*.75} {x-21} 178z"/></clipPath>
<g clip-path="url(#e{x})"><rect x="{x-24}" y="140" width="48" height="70" fill="#fffaf5"/><ellipse cx="{x}" cy="179" rx="{r}" ry="{r*1.35}" fill="{iris}"/><ellipse cx="{x}" cy="176" rx="{r*.5}" ry="{r*.7}" fill="{dark}"/><path d="M{x-24} 140h48v{h*.0+178-140-h+9}h-48z" fill="{dark}" opacity=".18"/></g>
<circle cx="{x-5}" cy="170" r="4.5" fill="#fff"/><circle cx="{x+5}" cy="186" r="2.2" fill="#fff"/>
<path d="M{x-22} 179Q{x-12} {top-7} {x} {top-1}Q{x+16} {top-3} {x+22} 179" fill="none" stroke="{dark}" stroke-width="5" stroke-linecap="round"/>
<path d="M{x-22*s} 178l{-6*s} -5" stroke="{dark}" stroke-width="4" stroke-linecap="round"/>'''

FACES = {  # eyes, brow (inner dy, outer dy), mouth, blush, extra
 "neutral":  ("open", 0, 0, '<path d="M141 226q9 4 18 0" class="m"/>', .15, ""),
 "happy":    ("closed", -4, 0, '<path d="M134 220q16 20 32 0z" fill="#a8434d"/>', .4, ""),
 "angry":    ("narrow", 11, -5, '<path d="M139 229q11 -8 22 0" class="m"/>', .1, ""),
 "hurt":     ("sad", -9, 5, '<path d="M141 229q9 -6 18 0" class="m"/>', .2, '<path d="M108 200q-7 12 0 17q8 -4 0 -17" fill="#a9d8f0"/>'),
 "flustered":("wide", -5, 0, '<path d="M137 226q4 -6 8 0t8 0t8 0" class="m"/>', .75, '<path d="M206 118q-8 14 0 19q9 -5 0 -19" fill="#a9d8f0"/>'),
 "scared":   ("wide", -10, 3, '<ellipse cx="150" cy="228" rx="8" ry="10" fill="#7d2f3a"/>', .05, '<path d="M92 118q-8 14 0 19q9 -5 0 -19M208 108q-8 14 0 19q9 -5 0 -19" fill="#a9d8f0"/>'),
}

def bust(face, p):
    eyes, inner, outer, mouth, blush, extra = FACES[face]
    skin, shade, hair, hair2, iris, dark = p["skin"], p["shade"], p["hair"], p["hair2"], p["iris"], p["dark"]
    if p.get("eyes") and face == "neutral": eyes, inner, outer = p["eyes"]
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 360"><style>.m{{fill:none;stroke:#8d3e47;stroke-width:3.5;stroke-linecap:round}}</style>
{p["back"]}
<path d="M128 232h44v44q-22 26 -44 0z" fill="{shade}"/>
{p["body"]}
<path d="M86 146Q84 86 150 84Q216 86 214 146Q214 196 188 226Q166 250 150 252Q134 250 112 226Q86 196 86 146z" fill="{skin}"/>
<ellipse cx="108" cy="208" rx="15" ry="7" fill="#f0708a" opacity="{blush}"/><ellipse cx="192" cy="208" rx="15" ry="7" fill="#f0708a" opacity="{blush}"/>
{eye(117, eyes, iris, dark, False)}{eye(183, eyes, iris, dark, True)}
<path d="M98 {142+outer}Q116 {134+(inner+outer)/2} 134 {142+inner}M202 {142+outer}Q184 {134+(inner+outer)/2} 166 {142+inner}" fill="none" stroke="{hair2}" stroke-width="4.5" stroke-linecap="round"/>
<path d="M150 200l-3 7h4" fill="none" stroke="{shade}" stroke-width="3" stroke-linecap="round"/>
{mouth}{p["front"]}{extra}</svg>'''

margot = dict(skin="#fbe0cd", shade="#eebfa5", hair="#b5562f", hair2="#85381d", iris="#4f8a5b", dark="#3b2020",
 back='<path d="M76 140Q70 70 150 68Q230 70 224 140Q228 200 210 236Q150 262 90 236Q72 200 76 140z" fill="#85381d"/>',
 body='''<path d="M40 360Q44 284 122 266L150 288L178 266Q256 284 260 360z" fill="#3a3550"/>
<path d="M100 360L108 272Q150 312 192 272L200 360z" fill="#fbf7ef"/><path d="M118 264l32 24l-26 16zM182 264l-32 24l26 16z" fill="#fff" stroke="#d8d0c4" stroke-width="2"/>
<path d="M150 288l-13 9v-15zM150 288l13 9v-15z" fill="#b8405a"/>''',
 front='''<path d="M82 160Q72 84 150 80Q228 84 218 160Q212 132 196 116Q190 134 178 140Q180 122 172 112Q156 138 128 142Q136 128 134 116Q108 128 98 146Q90 150 82 160z" fill="#b5562f"/>
<path d="M84 150q-12 44 4 82q10 -4 8 -14q-10 -34 -2 -66zM216 150q12 44 -4 82q-10 -4 -8 -14q10 -34 2 -66z" fill="#b5562f"/>
<path d="M112 104q34 -18 66 -4" fill="none" stroke="#dd8a5c" stroke-width="5" stroke-linecap="round"/>
<path d="M88 92Q92 40 150 40Q208 40 212 92Q150 66 88 92z" fill="#fff"/><path d="M82 96q8 -14 17 -8q6 -12 17 -6q8 -10 18 -3q8 -8 16 -1q8 -7 16 1q10 -7 18 3q11 -6 17 6q9 -6 17 8q-68 -30 -136 0z" fill="#fff" stroke="#d8d0c4" stroke-width="2"/>''')
severine = dict(skin="#fbeae2", shade="#e6c4bd", hair="#26202f", hair2="#16121e", iris="#c22f45", dark="#1b1220", eyes=("narrow", 7, -5),
 back='<path d="M70 140Q62 56 150 54Q238 56 230 140Q240 250 268 344Q150 372 32 344Q60 250 70 140z" fill="#16121e"/>',
 body='''<path d="M46 360Q50 292 124 268Q150 300 176 268Q250 292 254 360z" fill="#fbf7f3"/><path d="M124 268q26 32 52 0l8 6q-34 44 -68 0z" fill="#e4dbe4"/><path d="M150 298v62" stroke="#d8cdd8" stroke-width="3"/>''',
 front='''<path d="M80 170Q64 76 150 72Q236 76 220 170Q216 132 190 110Q170 100 158 88Q140 116 108 126Q92 138 80 170z" fill="#26202f"/>
<path d="M80 150Q66 230 84 322Q98 300 94 250Q90 200 92 150zM220 150Q234 230 216 322Q202 300 206 250Q210 200 208 150z" fill="#26202f"/>
<path d="M104 100q22 -16 50 -14M176 92q18 6 26 20" fill="none" stroke="#5d5278" stroke-width="5" stroke-linecap="round"/>''')
adrien = dict(skin="#f3d6c0", shade="#d9a98c", hair="#4a3328", hair2="#2e1e18", iris="#4d6f94", dark="#221a1e",
 back='<path d="M80 130Q80 66 150 62Q222 66 220 130Q222 170 212 190L88 190Q78 170 80 130z" fill="#2e1e18"/>',
 body='''<path d="M20 360Q22 288 118 262L150 292L182 262Q278 288 280 360z" fill="#23314a"/><path d="M118 262l32 30l32 -30l6 98h-76z" fill="#f4efe6"/>
<path d="M118 258L92 276L122 330L136 296zM182 258L208 276L178 330L164 296z" fill="#1a2538"/><path d="M134 272q16 16 32 0l4 22q-20 14 -40 0z" fill="#e2dccf"/><circle cx="96" cy="322" r="5" fill="#d6ad5c"/><circle cx="204" cy="322" r="5" fill="#d6ad5c"/>''',
 front='''<path d="M82 156Q66 74 148 68Q236 66 218 156Q214 130 204 112Q176 120 158 100Q160 118 150 128Q136 104 118 108Q98 118 94 136Q90 146 82 156z" fill="#4a3328"/>
<path d="M148 70q-18 -22 -34 -12q22 0 24 16zM160 70q14 -20 34 -8q-20 0 -22 14z" fill="#4a3328"/><path d="M112 92q30 -16 62 -6" fill="none" stroke="#7a5742" stroke-width="5" stroke-linecap="round"/>''')
for name, p, faces in (("adrien", adrien, FACES), ("margot", margot, FACES), ("severine", severine, ["neutral"])):
    (ROOT / name).mkdir(parents=True, exist_ok=True)
    for f in faces: (ROOT / name / f"{f}.svg").write_text(bust(f, p), encoding="utf-8")
