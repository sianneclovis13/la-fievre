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
isaure = dict(skin="#fdeadb", shade="#efc7ad", hair="#ecc36b", hair2="#a9762c", iris="#b9803a", dark="#3a2718",
 back="""<path d="M74 142Q66 62 150 58Q234 62 226 142Q232 210 252 262Q236 288 214 268Q150 262 86 268Q64 288 48 262Q68 210 74 142z" fill="#c99643"/>""",
 body="""<path d="M36 360Q42 286 120 264L150 288L180 264Q258 286 264 360z" fill="#4a78b8"/><path d="M96 276Q150 322 204 276L198 256Q150 288 102 256z" fill="#f7f3ea"/><path d="M104 264q10 14 22 18M196 264q-10 14 -22 18M138 288q12 5 24 0" stroke="#d9d0bf" stroke-width="3" fill="none"/>
<path d="M150 306v54" stroke="#36598c" stroke-width="3"/><circle cx="142" cy="322" r="4.5" fill="#e6bf4f"/><circle cx="142" cy="344" r="4.5" fill="#e6bf4f"/><path d="M190 316q8 -9 14 0q8 7 0 13q-7 8 -14 0q-8 -6 0 -13z" fill="#fff"/><circle cx="197" cy="323" r="3.5" fill="#e6bf4f"/>""",
 front="""<path d="M80 168Q64 76 150 70Q236 76 220 168Q216 140 206 124Q190 122 178 108Q164 126 140 124Q144 116 142 108Q122 128 100 130Q90 146 80 168z" fill="#ecc36b"/>
<path d="M82 146Q66 196 58 256Q70 268 80 252Q74 226 92 206Q86 176 90 150zM218 146Q234 196 242 256Q230 268 220 252Q226 226 208 206Q214 176 210 150z" fill="#ecc36b"/>
<path d="M104 102q40 -26 84 -4" fill="none" stroke="#fbe3a4" stroke-width="6" stroke-linecap="round"/><path d="M80 116Q92 66 150 62Q208 66 220 116" fill="none" stroke="#3f6aa8" stroke-width="11"/><path d="M206 88q22 -20 26 0q18 6 2 18q-8 16 -22 2q-16 -8 -6 -20z" fill="#3f6aa8"/><circle cx="217" cy="97" r="5" fill="#24406b"/>""")
boulangere = dict(skin="#f2c9ad", shade="#d49d7c", hair="#8d8078", hair2="#5c5049", iris="#7a5230", dark="#2d211d",
 back="""<path d="M74 146Q70 64 150 60Q230 64 226 146Q224 206 200 232H100Q76 206 74 146z" fill="#6f635c"/>""",
 body="""<path d="M10 360Q14 284 112 262L150 290L188 262Q286 284 290 360z" fill="#a5563f"/><path d="M84 360L98 284Q150 312 202 284L216 360z" fill="#fbf7ef"/><path d="M98 284L88 266M202 284L212 266" stroke="#fbf7ef" stroke-width="12"/><path d="M118 260l32 32l32 -32l8 12l-40 38l-40 -38z" fill="#e9d6b4"/><path d="M112 330q12 -6 22 2M170 344q12 -8 20 2" stroke="#e6dac4" stroke-width="6" stroke-linecap="round" fill="none"/>""",
 front="""<path d="M80 156Q74 92 150 86Q226 92 220 156Q214 126 186 116Q168 112 150 104Q132 112 114 116Q86 126 80 156z" fill="#8d8078"/><path d="M80 112Q78 40 150 36Q222 40 220 112Q150 78 80 112z" fill="#fffaf0"/><path d="M76 116Q150 78 224 116L222 102Q150 62 78 102z" fill="#f1cf8a"/>
<path d="M100 214q8 8 16 8M200 214q-8 8 -16 8M100 192q6 5 12 5M200 192q-6 5 -12 5" stroke="#d49d7c" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M196 218q9 -4 12 3" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".85"/>""")
colin = dict(skin="#fbdcc4", shade="#e8b698", hair="#a5673a", hair2="#6d3f20", iris="#5a7a9a", dark="#33211a",
 back="""<path d="M80 130Q80 66 150 62Q222 66 220 130Q224 176 210 196H90Q76 176 80 130z" fill="#6d3f20"/>""",
 body="""<path d="M56 360Q58 296 122 268H178Q242 296 244 360z" fill="#5c8f58"/><path d="M104 258Q150 290 196 258L202 284Q150 318 98 284z" fill="#b3384b"/><path d="M178 290l26 58l-24 6l-14 -56z" fill="#b3384b"/><path d="M182 338l20 -5M106 268q44 30 88 0" stroke="#e6bf4f" stroke-width="4" fill="none"/>""",
 front="""<path d="M80 160Q62 78 148 70Q238 74 220 160Q214 138 206 122L190 132L182 114L164 134L152 112L134 136L122 116L106 136L98 124Q90 142 80 160z" fill="#a5673a"/><path d="M140 72q-6 -24 -24 -20q14 6 14 24zM158 70q8 -26 26 -16q-16 2 -14 20z" fill="#a5673a"/>
<g fill="#d08d63"><circle cx="102" cy="204" r="2.4"/><circle cx="112" cy="210" r="2.4"/><circle cx="121" cy="203" r="2.4"/><circle cx="180" cy="203" r="2.4"/><circle cx="190" cy="210" r="2.4"/><circle cx="199" cy="204" r="2.4"/></g>""")

def svg(inner): return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 360">{inner}</svg>'
def goat(face):
    lid = {"neutral": '<path d="M84 146h40M176 146h40" stroke="#5a5046" stroke-width="7" stroke-linecap="round"/>', "happy": "", "angry": '<path d="M82 132l44 18M218 132l-44 18" stroke="#5a5046" stroke-width="9" stroke-linecap="round"/>'}[face]
    eyes = '<path d="M86 162q18 -18 36 0M178 162q18 -18 36 0" stroke="#2a2018" stroke-width="6" fill="none" stroke-linecap="round"/>' if face == "happy" else '<ellipse cx="104" cy="162" rx="19" ry="17" fill="#e6bf4f" stroke="#2a2018" stroke-width="4"/><ellipse cx="196" cy="162" rx="19" ry="17" fill="#e6bf4f" stroke="#2a2018" stroke-width="4"/><rect x="92" y="158" width="24" height="8" rx="3" fill="#1d1518"/><rect x="184" y="158" width="24" height="8" rx="3" fill="#1d1518"/>'
    mouth = {"neutral": '<path d="M126 262q14 10 30 4q12 -2 20 -8" class="k"/>', "happy": '<path d="M122 256q28 26 56 0" class="k"/><path d="M160 266q30 0 46 18q-20 10 -40 -4z" fill="#3a3344"/><path d="M176 272q12 4 20 12" stroke="#6b607c" stroke-width="3" fill="none"/>', "angry": '<path d="M124 268q26 -14 52 0" class="k"/>'}[face]
    puff = '<path d="M106 238q-26 2 -32 16M194 238q26 2 32 16" stroke="#fff" stroke-width="9" stroke-linecap="round" fill="none" opacity=".8"/>' if face == "angry" else ""
    return svg(f"""<style>.k{{fill:none;stroke:#5a4438;stroke-width:5;stroke-linecap:round}}</style><path d="M30 360Q36 268 112 252H188Q264 268 270 360z" fill="#d9d0bf"/><path d="M60 360q4 -40 24 -58M106 360q-4 -34 6 -60M194 360q4 -34 -6 -60M240 360q-4 -40 -24 -58" stroke="#bfb49f" stroke-width="7" fill="none" stroke-linecap="round"/>
<path d="M118 92Q92 62 98 8Q124 22 142 88zM182 92Q208 62 202 8Q176 22 158 88z" fill="#9c8f7b"/><path d="M106 34l16 -6M108 52l20 -8M116 70l18 -8M194 34l-16 -6M192 52l-20 -8M184 70l-18 -8" stroke="#6f6453" stroke-width="4"/>
<path d="M84 122Q34 112 16 144Q42 172 86 154zM216 122Q266 112 284 144Q258 172 214 154z" fill="#e9e2d4"/><path d="M74 132q-28 -4 -40 12q20 10 42 4zM226 132q28 -4 40 12q-20 10 -42 4z" fill="#e8b9a4"/>
<path d="M80 128Q84 78 150 76Q216 78 220 128Q222 188 196 232Q184 284 150 286Q116 284 104 232Q78 188 80 128z" fill="#f6f0e4"/><path d="M114 218Q150 194 186 218Q194 278 150 284Q106 278 114 218z" fill="#ead9c6"/><path d="M128 232q6 -9 14 2M172 232q-6 -9 -14 2" stroke="#5a4438" stroke-width="6" stroke-linecap="round" fill="none"/>
<path d="M126 280Q134 340 154 350Q160 330 176 278Q150 292 126 280z" fill="#cfc4b0"/><path d="M122 84Q134 124 150 104Q162 128 180 84Q150 62 122 84z" fill="#d9d0bf"/>{eyes}{lid}{mouth}{puff}""")
def shutter(face):
    s = '<rect width="300" height="360" fill="#cbbfb0"/>' + "".join(f'<path d="M{(y//40%2)*-30+x} {y}h56v34h-56z" fill="#c1b4a4"/>' for y in range(0, 360, 40) for x in range(0, 330, 62))
    s += '<rect x="34" y="40" width="232" height="280" rx="6" fill="#4c2d1e"/><rect x="46" y="52" width="208" height="256" fill="#120d14"/>'
    gap = 0 if face == "closed" else 28
    for side in (0, 1):
        x = 46 if side == 0 else 150 + gap
        w = 104 - gap
        s += f'<rect x="{x}" y="52" width="{w}" height="256" fill="#8e3350"/>' + "".join(f'<path d="M{x+10} {y}h{w-20}" stroke="#6e2440" stroke-width="9"/><path d="M{x+10} {y-5}h{w-20}" stroke="#b05070" stroke-width="2"/>' for y in range(74, 300, 19))
    if face == "eyes": s += '<ellipse cx="136" cy="176" rx="11" ry="13" fill="#fffaf5"/><ellipse cx="164" cy="176" rx="11" ry="13" fill="#fffaf5"/><circle cx="138" cy="179" r="5" fill="#2a2018"/><circle cx="162" cy="179" r="5" fill="#2a2018"/><path d="M125 158q10 -8 20 -2M175 158q-10 -8 -20 -2" stroke="#8d8078" stroke-width="4" fill="none" stroke-linecap="round"/>'
    return svg(s + '<path d="M26 320h248v16H26z" fill="#f4f7f9"/><path d="M40 336l5 18l5 -18M92 336l4 12l4 -12M214 336l5 20l5 -20" fill="#e3edf3"/>')
def crowd(face):
    folk = [(58, 190, "#8d5a3a", "#b3384b", "#5c4a6e"), (242, 184, "#3a2d28", "#e6bf4f", "#4a6b48"), (150, 158, "#b9b0a8", "#4a78b8", "#7a4a3a"), (100, 262, "#c98a45", "#5c8f58", "#a5563f"), (204, 262, "#6d3f20", "#a83a5c", "#3f5f86")]
    s = '<g stroke-linejoin="round">'
    for i, (x, y, hair, hat, coat) in enumerate(folk):
        s += f'<path d="M{x-58} 360Q{x-54} {y+58} {x} {y+44}Q{x+54} {y+58} {x+58} 360z" fill="{coat}"/><ellipse cx="{x}" cy="{y-6}" rx="43" ry="45" fill="{hair}"/><ellipse cx="{x}" cy="{y+6}" rx="36" ry="40" fill="{["#f2c9ad", "#d9a47e", "#f3d6c0", "#fbdcc4", "#b97f5a"][i]}"/><path d="M{x-37} {y-10}Q{x} {y-34} {x+37} {y-10}Q{x+34} {y-46} {x} {y-46}Q{x-34} {y-46} {x-37} {y-10}z" fill="{hair}"/><path d="M{x-26} {y-34}L{x+2} {y-92}L{x+27} {y-34}Q{x} {y-44} {x-26} {y-34}z" fill="{hat}"/><path d="M{x-15} {y-56}l25 -12" stroke="#fff" stroke-width="4" opacity=".7"/><circle cx="{x+2}" cy="{y-94}" r="8" fill="#fff"/>'
        if face == "happy": s += f'<path d="M{x-23} {y+3}q8 -9 16 0M{x+7} {y+3}q8 -9 16 0" stroke="#2a2018" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M{x-13} {y+17}q13 20 26 0z" fill="#a8434d"/>'
        else: s += f'<circle cx="{x-14}" cy="{y+2}" r="9" fill="#fff"/><circle cx="{x+14}" cy="{y+2}" r="9" fill="#fff"/><circle cx="{x-14}" cy="{y+3}" r="3.5" fill="#2a2018"/><circle cx="{x+14}" cy="{y+3}" r="3.5" fill="#2a2018"/><path d="M{x-26} {y-17}l17 -6M{x+26} {y-17}l-17 -6" stroke="{hair}" stroke-width="4"/><ellipse cx="{x}" cy="{y+27}" rx="7" ry="10" fill="#7d2f3a"/>'
    return svg(s + "</g>")

for name, p, faces in (("adrien", adrien, FACES), ("margot", margot, FACES), ("severine", severine, ["neutral"]), ("isaure", isaure, FACES), ("boulangere", boulangere, FACES), ("colin", colin, FACES)):
    (ROOT / name).mkdir(parents=True, exist_ok=True)
    for f in faces: (ROOT / name / f"{f}.svg").write_text(bust(f, p), encoding="utf-8")
for name, draw, faces in (("bouc", goat, ["neutral", "happy", "angry"]), ("volet", shutter, ["closed", "eyes"]), ("foule", crowd, ["happy", "scared"])):
    (ROOT / name).mkdir(parents=True, exist_ok=True)
    for f in faces: (ROOT / name / f"{f}.svg").write_text(draw(f), encoding="utf-8")
