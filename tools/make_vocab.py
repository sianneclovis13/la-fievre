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
une|un / une|a, one|with feminine nouns
va|aller|goes (tout va bien: all is well)|verb
venu|venir|came (est venu: he came)|past form
vivante|vivant|alive (a woman)|adjective, feminine
vous|vous|you (polite, or several people)|
accord|d'accord|agreement (d'accord: all right, OK)|masculine
ai|avoir|have (j'ai)|verb
aime|aimer|love, like|verb
allez|aller|go (vous allez)|verb
alors|alors|so, then|
amie|ami|friend (a woman)|feminine: une amie
amour|amour|love|masculine: l'amour
après|après|after|
arbre|arbre|tree|masculine: un arbre
as|avoir|have (tu as)|verb
assez|assez|enough|
attend|attendre|waits, is waiting|verb
attendez|attendre|wait! (vous)|verb
attends|attendre|wait (j'attends)|verb
aujourd|aujourd'hui|today (aujourd'hui)|
aussi|aussi|also, too|
bague|bague|ring|feminine: une bague
bal|bal|ball (a dance)|masculine: un bal
banc|banc|bench|masculine: un banc
beau|beau|handsome, beautiful|adjective, masculine
beaucoup|beaucoup|a lot, much|
belle|beau|beautiful|adjective, feminine
blanc|blanc|white|adjective, masculine
blanche|blanc|white|adjective, feminine
blanches|blanc|white|adjective, feminine plural
bleu|bleu|blue|adjective, masculine
bon|bon|good|adjective, masculine
bonne|bon|good (bonne nuit: goodnight)|adjective, feminine
boue|boue|mud|feminine: la boue
bougie|bougie|candle|feminine: une bougie
bus|bus|bus|masculine: un bus
cache|cacher|hide (je cache)|verb
cachez|cacher|hide (vous cachez)|verb
café|café|coffee, café|masculine: un café
casse|casser|break|verb
cassée|cassé|broken|adjective, feminine
ces|ce|these, those|
cette|ce|this, that|with feminine nouns
chapeau|chapeau|hat|masculine: un chapeau
chat|chat|cat|masculine: un chat
chaud|chaud|hot, warm (j'ai chaud: I'm hot)|adjective, masculine
chaude|chaud|hot, warm|adjective, feminine
chausson|chausson|slipper|masculine: un chausson
chez|chez|at the home of|
chiens|chien|dogs|masculine: un chien
chose|chose|thing (quelque chose: something)|feminine: une chose
clé|clé|key|feminine: une clé
comme|comme|like, as|
connais|connaître|know (a person or thing)|verb
connaît|connaître|knows (a person or thing)|verb
content|content|happy, pleased (a man)|adjective, masculine
contente|content|happy, pleased (a woman)|adjective, feminine
criez|crier|shout (vous criez)|verb
cuisine|cuisine|kitchen|feminine: une cuisine
d|de|of, from (de, before a vowel)|
dame|dame|lady|feminine: une dame
de|de|of, from, some|
debout|debout|standing up|
dehors|dehors|outside|
demain|demain|tomorrow|
demoiselle|demoiselle|young lady|feminine
depuis|depuis|since, for|
derrière|derrière|behind|
des|des|some, of the|
deux|deux|two|
devant|devant|in front of|
dis|dire|say (je dis, tu dis)|verb
dit|dire|says|verb
dites|dire|say (vous dites)|verb
dix|dix|ten|
dormez|dormir|sleep (vous dormez)|verb
dors|dormir|sleep (je dors)|verb
dort|dormir|sleeps, is asleep|verb
doux|doux|soft, gentle|adjective, masculine
droite|droit|right (la main droite)|adjective, feminine
drôle|drôle|funny|adjective
du|du|of the, some (de + le)|
eau|eau|water|feminine: une eau
elle|elle|she, it|
encore|encore|again, still (pas encore: not yet)|
expliquez|expliquer|explain (vous)|verb
faim|faim|hunger (avoir faim: to be hungry)|feminine: la faim
fais|faire|do, make (je fais)|verb
fait|faire|does, makes (il fait froid: it's cold)|verb
fatigué|fatigué|tired (a man)|adjective, masculine
fatiguée|fatigué|tired (a woman)|adjective, feminine
ferme|fermer|close|verb
fermé|fermé|closed, locked|adjective, masculine
fesses|fesse|bottom, buttocks|feminine plural
fini|finir|finished (j'ai fini)|past form
fleurs|fleur|flowers|feminine: une fleur
fois|fois|time (une fois: once)|feminine
froid|froid|cold (j'ai froid: I'm cold)|adjective, masculine
froide|froid|cold|adjective, feminine
gare|gare|station|feminine: une gare
gauche|gauche|left|
grand|grand|big, tall|adjective, masculine
grande|grand|big, tall|adjective, feminine
grenouille|grenouille|frog|feminine: une grenouille
gris|gris|grey|adjective, masculine
haie|haie|hedge|feminine: une haie
haute|haut|high, tall|adjective, feminine
heures|heure|hours, o'clock|feminine: une heure
hier|hier|yesterday|
hiver|hiver|winter|masculine: un hiver
hui|aujourd'hui|today (aujourd'hui)|
ici|ici|here|
idiots|idiot|idiots|masculine
jamais|jamais|never|
jaune|jaune|yellow|adjective
jeu|jeu|game|masculine: un jeu
joli|joli|pretty|adjective, masculine
jolie|joli|pretty|adjective, feminine
journal|journal|newspaper, diary|masculine: un journal
juge|juger|judges|verb
laine|laine|wool|feminine: la laine
laisse|laisser|leave, let|verb
lait|lait|milk|masculine: le lait
les|le / la|the|plural
lettre|lettre|letter|feminine: une lettre
lettres|lettre|letters|feminine: une lettre
ligne|ligne|line, row|feminine: une ligne
lire|lire|to read|verb
lis|lire|read (je lis)|verb
lit|lit|bed (un lit), or reads (il lit)|masculine: un lit
lits|lit|beds|masculine: un lit
livre|livre|book|masculine: un livre
livres|livre|books|masculine: un livre
longtemps|longtemps|a long time|
lui|lui|him (à lui: his)|
lundi|lundi|Monday|masculine
lune|lune|moon|feminine: la lune
m|me|me (me, before a vowel)|
ma|mon|my|with feminine nouns
main|main|hand|feminine: une main
maintenant|maintenant|now|
maison|maison|house|feminine: une maison
mange|manger|eats|verb
mangé|manger|eaten (j'ai mangé: I ate)|past form
marron|marron|brown|adjective
me|me|me|
mensonges|mensonge|lies|masculine: un mensonge
merci|merci|thank you|
mes|mon|my|with plural nouns
met|mettre|puts|verb
miaou|miaou|miaow|
mon|mon|my|with masculine nouns
monte|monter|climbs, goes up|verb
morceau|morceau|piece|masculine: un morceau
mort|mort|dead (a man)|adjective, masculine
morte|mort|dead (a woman)|adjective, feminine
mortes|mort|dead|adjective, feminine plural
mots|mot|words|masculine: un mot
méchante|méchant|wicked, unkind (a woman)|adjective, feminine
neige|neige|snow|feminine: la neige
nez|nez|nose|masculine: un nez
noir|noir|black, dark|adjective, masculine
noires|noir|black|adjective, feminine plural
nom|nom|name|masculine: un nom
nuit|nuit|night|feminine: une nuit
occupé|occupé|busy (a man)|adjective, masculine
oiseau|oiseau|bird|masculine: un oiseau
on|on|we, people, someone|
onze|onze|eleven|
orange|orange|orange|adjective
ouvert|ouvert|open|adjective, masculine
page|page|page|feminine: une page
panier|panier|basket|masculine: un panier
papier|papier|paper|masculine: un papier
papillon|papillon|butterfly, moth|masculine: un papillon
par|par|by, through (par là: that way)|
parle|parler|talks, speaks|verb
parlez|parler|talk, speak (vous parlez)|verb
part|partir|leaves|verb
parti|partir|gone, left (il est parti: he has gone)|past form
patte|patte|paw|feminine: une patte
perds|perdre|lose (je perds)|verb
perdez|perdre|lose (vous perdez)|verb
perdu|perdre|lost (j'ai perdu: I've lost)|past form
personne|personne|nobody, person|
petite|petit|small|adjective, feminine
peu|peu|little (un peu: a little)|
pie|pie|magpie|feminine: une pie
pieds|pied|feet|masculine: un pied
plaît|plaire|pleases (s'il vous plaît: please)|verb
plume|plume|pen, quill, feather|feminine: une plume
plus|plus|more (ne… plus: no longer)|
poche|poche|pocket|feminine: une poche
poisson|poisson|fish|masculine: un poisson
portail|portail|gate|masculine: un portail
poulet|poulet|chicken|masculine: un poulet
pour|pour|for|
prends|prendre|take (je prends)|verb
problème|problème|problem|masculine: un problème
quart|quart|quarter|masculine: un quart
quel|quel|which, what|with masculine nouns
quelle|quel|which, what|with feminine nouns
quelqu|quelqu'un|someone (quelqu'un)|
quelque|quelque chose|some (quelque chose: something)|
qui|qui|who|
quoi|quoi|what|
regarde|regarder|looks at, look at|verb
regardez|regarder|look (vous)|verb
retard|retard|lateness (en retard: late)|masculine
ridicule|ridicule|ridiculous|adjective
rien|rien|nothing|
riez|rire|laugh (vous riez)|verb
rit|rire|laughs|verb
robes|robe|dresses|feminine: une robe
rose|rose|pink|adjective
rosier|rosier|rose bush|masculine: un rosier
rouge|rouge|red|adjective
ruban|ruban|ribbon|masculine: un ruban
répétez|répéter|repeat (vous)|verb
réponse|réponse|answer|feminine: une réponse
s|se / si|part of « s'il vous plaît » (please)|
sais|savoir|know (je sais)|verb
sait|savoir|knows|verb
samedi|samedi|Saturday|masculine
savez|savoir|know (vous savez)|verb
savoir|savoir|to know|verb
seule|seul|only, alone|adjective, feminine
si|si|yes (after a negative), if|
soir|soir|evening|masculine: un soir
sont|être|are (ils sont, elles sont)|verb
soupe|soupe|soup|feminine: une soupe
sous|sous|under|
statue|statue|statue|feminine: une statue
sur|sur|on|
sûr|sûr|sure (bien sûr: of course)|adjective
sœur|sœur|sister|feminine: une sœur
tard|tard|late|
tasses|tasse|cups|feminine: une tasse
thé|thé|tea|masculine: un thé
tiroir|tiroir|drawer|masculine: un tiroir
toujours|toujours|always, still|
train|train|train|masculine: un train
triste|triste|sad|adjective
téléphone|téléphone|telephone|masculine: un téléphone
vent|vent|wind|masculine: le vent
venez|venir|come (vous)|verb
vert|vert|green|adjective, masculine
veux|vouloir|want (je veux)|verb
vieille|vieux|old|adjective, feminine
village|village|village|masculine: un village
violet|violet|purple|adjective, masculine
vite|vite|quickly, fast|
voici|voici|here is|
voilà|voilà|there, here it is|
vois|voir|see (je vois)|verb
voit|voir|sees|verb
vos|votre|your|with plural nouns
votre|votre|your|
voudrais|vouloir|would like (je voudrais)|verb
vrai|vrai|true|adjective
y|y|there (il y a: there is)|
yeux|œil|eyes|masculine: un œil, des yeux
ça|ça|that, it|
écris|écrire|write (j'écris)|verb
écriture|écriture|handwriting|feminine: une écriture
écrivez|écrire|write (vous)|verb
joue|jouer|plays|verb
table|table|table|feminine: une table
fontaine|fontaine|fountain|feminine: une fontaine
désolé|désolé|sorry (a man)|adjective, masculine
noire|noir|black|adjective, feminine
chaise|chaise|chair|feminine: une chaise
fermée|fermé|closed, locked|adjective, feminine
tranquille|tranquille|quiet, at peace|adjective
comment|comment|how, what|
t|te|yourself, you (te, before a vowel)|
appelles|s'appeler|are called (tu t'appelles)|verb
abord|d'abord|first (d'abord)|
adieu|adieu|farewell|
âge|âge|age|masculine: un âge
aimez|aimer|love, like (vous aimez)|verb
aller|aller|to go|verb
ami|ami|friend (a man)|masculine: un ami
amis|ami|friends|masculine: un ami
an|an|year|masculine: un an
ans|an|years (j'ai sept ans: I'm seven)|masculine: un an
anniversaire|anniversaire|birthday|masculine: un anniversaire
argent|argent|money|masculine: l'argent
arrive|arriver|arrives (j'arrive: I'm coming)|verb
arrivée|arriver|arrived (elle est arrivée)|past form
attention|attention|careful!|feminine
autre|autre|other|adjective
beaux|beau|beautiful|adjective, masculine plural
bellamy|Bellamy|Isaure's surname|name
bête|bête|stupid, silly|adjective
beurre|beurre|butter|masculine: le beurre
biscuit|biscuit|biscuit, or somebody's name|masculine: un biscuit
bleue|bleu|blue|adjective, feminine
bois|boire|drink (je bois)|verb
boit|boire|drinks|verb
boîte|boîte|box|feminine: une boîte
bonnes|bon|good|adjective, feminine plural
bouc|bouc|billy goat|masculine: un bouc
bouge|bouger|move (je bouge)|verb
bouh|bouh|boo!|
boulangerie|boulangerie|bakery|feminine: une boulangerie
bravo|bravo|well done!|
brioche|brioche|a small, soft, buttery loaf|feminine: une brioche
brioches|brioche|small, soft, buttery loaves|feminine: une brioche
buvez|boire|drink (vous buvez)|verb
carte|carte|card, map|feminine: une carte
cent|cent|a hundred|
chance|chance|luck (avoir de la chance: to be lucky)|feminine: la chance
chaussette|chaussette|sock|feminine: une chaussette
cher|cher|dear, expensive|adjective, masculine
cheveux|cheveu|hair (always plural: les cheveux)|masculine plural
chèvre|chèvre|goat (a she-goat)|feminine: une chèvre
colin|Colin|a boy's name|name
comprend|comprendre|understands|verb
condoléances|condoléances|sympathy, after a death|feminine plural
connaissez|connaître|know (vous connaissez)|verb
court|court|short|adjective, masculine
crois|croire|think, believe (je crois)|verb
croit|croire|believes|verb
déjà|déjà|already|
dessus|dessus|on it, on top|
doigt|doigt|finger|masculine: un doigt
donne|donner|give! (tu)|verb
dragon|dragon|dragon|masculine: un dragon
écoute|écouter|listen (j'écoute)|verb
écrit|écrire|writes|verb
église|église|church|feminine: une église
enfin|enfin|at last, or well…|
épée|épée|sword|feminine: une épée
espions|espion|spies|masculine: un espion
euh|euh|er…|
faites|faire|do, make (vous faites)|verb
famille|famille|family|feminine: une famille
fantôme|fantôme|ghost|masculine: un fantôme
fantômes|fantôme|ghosts|masculine: un fantôme
faut|falloir|is needed (il me faut: I need)|verb
fermés|fermé|closed|adjective, masculine plural
fête|fête|party|feminine: une fête
folle|fou|mad (a woman)|adjective, feminine
forêt|forêt|forest|feminine: une forêt
fournier|Fournier|the baker's surname|name
fruits|fruit|fruit|masculine: un fruit
garde|garder|keep (je garde)|verb
gâteau|gâteau|cake|masculine: un gâteau
gentille|gentil|kind, nice (a woman)|adjective, feminine
hi|hi hi|hee hee|
homme|homme|man|masculine: un homme
honte|honte|shame (avoir honte: to be ashamed)|feminine: la honte
horloge|horloge|clock|feminine: une horloge
idiot|idiot|idiot|masculine: un idiot
ils|ils|they|
important|important|important|adjective, masculine
isaure|Isaure|a woman's name|name
jeudi|jeudi|Thursday|masculine
jeudis|jeudi|Thursdays|masculine
jour|jour|day|masculine: un jour
jusqu|jusqu'à|until (jusqu'à)|
lâchez|lâcher|let go (vous)|verb
liste|liste|list|feminine: une liste
loin|loin|far|
long|long|long|adjective, masculine
lu|lire|read (il a lu)|past form
madame|madame|Madam, Mrs|feminine
mal|mal|pain (avoir mal: to hurt)|masculine
maman|maman|Mum|feminine
mangez|manger|eat (vous mangez)|verb
mardi|mardi|Tuesday|masculine
même|même|same|adjective
mercredi|mercredi|Wednesday|masculine
mère|mère|mother|feminine: une mère
mêêê|mêêê|maaa (what goats say)|
midi|midi|noon|masculine
mieux|mieux|better|
moins|moins|less|
moitié|moitié|half|feminine: une moitié
morts|mort|dead people|masculine plural
mouche|mouche|fly|feminine: une mouche
noms|nom|names|masculine: un nom
normale|normal|normal|adjective, feminine
nouveau|nouveau|new|adjective, masculine
œil|œil|eye|masculine: un œil, des yeux
ont|avoir|have (ils ont)|verb
oreilles|oreille|ears|feminine: une oreille
ouverte|ouvert|open|adjective, feminine
ouvre|ouvrir|open! (tu), or I open|verb
pain|pain|bread, loaf|masculine: un pain
partez|partir|leave (vous partez)|verb
partout|partout|everywhere|
pauvre|pauvre|poor|adjective
piège|piège|trap|masculine: un piège
pique|pique|spades (in a pack of cards)|masculine
places|place|seats, places|feminine: une place
plan|plan|plan|masculine: un plan
pleut|pleuvoir|is raining (il pleut)|verb
presque|presque|almost|
puits|puits|well (for water)|masculine: un puits
qu|que|that (que, before a vowel)|
quand|quand|when|
question|question|question|feminine: une question
questions|question|questions|feminine: une question
raisins|raisin|grapes, or here raisins (raisins secs)|masculine: un raisin
rentre|rentrer|go home (je rentre)|verb
reste|rester|stay, stays|verb
reviens|revenir|come back (je reviens)|verb
ronde|rond|round|adjective, feminine
rouges|rouge|red|adjective, plural
route|route|road|feminine: une route
sang|sang|blood|masculine: le sang
sans|sans|without|
secret|secret|secret|masculine: un secret
secrets|secret|secrets|masculine: un secret
sept|sept|seven|
seul|seul|only, alone|adjective, masculine
sommeil|sommeil|sleep (avoir sommeil: to be sleepy)|masculine: le sommeil
son|son|his, her|with masculine nouns
suite|suite|(tout de suite: straight away)|feminine
tambour|tambour|drum|masculine: un tambour
tarte|tarte|tart|feminine: une tarte
te|te|you, yourself (goes with tu)|
ton|ton|your (goes with tu)|with masculine nouns
tonneau|tonneau|barrel|masculine: un tonneau
tous|tout|all (tous les jeudis: every Thursday)|masculine plural
toute|tout|all (toute seule: all alone)|feminine
toutes|tout|all|feminine plural
travail|travail|work|masculine: le travail
trop|trop|too, too much|
trou|trou|hole|masculine: un trou
vache|vache|cow|feminine: une vache
vieux|vieux|old|adjective, masculine
voir|voir|to see|verb
voiture|voiture|carriage (car, these days)|feminine: une voiture
volet|volet|shutter|masculine: un volet
volets|volet|shutters|masculine: un volet
voudrait|vouloir|would like (il voudrait)|verb
voudriez|vouloir|would like (vous voudriez)|verb
voulez|vouloir|want (vous voulez)|verb
voyez|voir|see (vous voyez)|verb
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
