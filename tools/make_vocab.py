"""Builds data/vocab.json. Usage: make_vocab.py path/to/fr_50k.txt
form | lemma | English | gender or grammar"""
import sys, json, pathlib
RAW = """
à|à|to, at, in|
a|avoir|has (il a, elle a)|verb
aïe|aïe|ow!|
adrien|Adrien|a man's name|name
ah|ah|ah|
anglaise|anglais|English (a woman)|adjective, feminine
armoire|armoire|wardrobe|feminine: une armoire
arrivé|arriver|arrived (est arrivé: he arrived)|past form
attend|attendre|waits, is waiting|verb
au|à|to the, at the (à + le)|
avec|avec|with|
avez|avoir|have (vous avez)|verb
b|bonjour|she's stammering|
bien|bien|good, well|
blessée|blessé|hurt, injured (a woman)|adjective, feminine
bonjour|bonjour|hello, good morning|
bureau|bureau|desk, office|masculine: un bureau
c|ce|it, that (c'est: it is)|
ce|ce|this, it|
champignon|champignon|mushroom|masculine: un champignon
chambre|chambre|bedroom|feminine: une chambre
chut|chut|shh!|
comprends|comprendre|understand (je comprends)|verb
comprenez|comprendre|understand (vous comprenez)|verb
dangereux|dangereux|dangerous|adjective, masculine
dans|dans|in|
désolée|désolé|sorry (a woman)|adjective, feminine
dormi|dormir|slept (vous avez dormi: you slept)|past form
en|en|in|
es|être|are (tu es)|verb
est|être|is (il est, elle est)|verb
et|et|and|
êtes|être|are (vous êtes)|verb
eu|avoir|had (a eu peur: was frightened)|past form
fenêtre|fenêtre|window|feminine: une fenêtre
feu|feu|fire|masculine: un feu
fièvre|fièvre|fever|feminine: la fièvre
furieux|furieux|furious|adjective, masculine
grave|grave|serious|adjective
habite|habiter|live (j'habite)|verb
il|il|he, it|
j|je|I (je, before a vowel)|
jardin|jardin|garden|masculine: un jardin
je|je|I|
jours|jour|days|masculine: un jour
l|le / la|the (le or la, before a vowel)|
la|le / la|the|with feminine nouns
là|là|there, here|
le|le / la|the|with masculine nouns
lentement|lentement|slowly|
lit|lit|bed|masculine: un lit
mademoiselle|mademoiselle|Miss|
mais|mais|but|
malade|malade|ill|adjective
maladroite|maladroit|clumsy (a woman)|adjective, feminine
margot|Margot|your maid's name|name
matin|matin|morning|masculine: un matin
médecin|médecin|doctor|masculine: un médecin
miroir|miroir|mirror|masculine: un miroir
moi|moi|me|
monde|monde|world, people (tout le monde: everyone)|masculine: le monde
monsieur|monsieur|sir, Mr|masculine
n|ne… pas|not, part 1 (ne, before a vowel)|
ne|ne… pas|not, part 1 (goes before the verb)|
non|non|no|
oh|oh|oh (oh là là: oh dear)|
ou|ou|or|
où|où|where|
oui|oui|yes|
parce|parce que|because (parce que)|
pardon|pardon|sorry, excuse me|
pas|ne… pas|not (goes after the verb)|
petit|petit|small|adjective, masculine
peur|peur|fear (avoir peur: to be frightened)|feminine: la peur
porte|porte|door|feminine: une porte
pourquoi|pourquoi|why|
prête|prêt|ready (a woman)|adjective, feminine
que|que|that (parce que: because)|
revoir|au revoir|see again (au revoir: goodbye)|
robe|robe|dress|feminine: une robe
secours|secours|help (au secours !: help!)|masculine
séverine|Séverine|you, apparently|name
suis|être|am (je suis)|verb
tasse|tasse|cup|feminine: une tasse
tout|tout|all, everything|
très|très|very|
trois|trois|three|
tu|tu|you (to one person you're close to)|
un|un / une|a, one|with masculine nouns
va|aller|goes (tout va bien: all is well)|verb
venu|venir|came (est venu: he came)|past form
vivante|vivant|alive (a woman)|adjective, feminine
vous|vous|you (polite, or several people)|
"""
rank = {}
for i, l in enumerate(open(sys.argv[1], encoding="utf-8"), 1):
    rank.setdefault(l.split()[0], i)
out = {}
for l in RAW.strip().splitlines():
    f, lemma, en, info = l.split("|")
    out[f] = {"lemma": lemma, "en": en, "info": info, "rank": rank.get(f) or rank.get(f + "'")}
p = pathlib.Path(__file__).parent.parent / "data/vocab.json"
p.write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
print(len(out), "forms;", [k for k, v in out.items() if not v["rank"] or v["rank"] > 3000])
