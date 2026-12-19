# PROTOTYPE JETABLE (spike) — Tee Line sur Apple Watch.
# But : vérifier qu'un « pack parcours allégé » pour la montre tient dans une taille raisonnable,
# et que les distances avant / centre / arrière du green se calculent simplement.
# Ce script ne touche à aucun fichier de l'app : il lit data*.json et écrit dans ce dossier.
#
# Lancer depuis la racine du dépôt :
#   python3 -I spikes/apple-watch/pack/faire_pack.py
#
# Sortie : spikes/apple-watch/pack/sortie/<parcours>.watch.json (+ .gz pour la taille compressée)
# et un tableau de tailles sur la console.

import gzip, json, math, os, sys

RACINE = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
SORTIE = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'sortie')
PARCOURS = {'phare': 'data.json', 'ilbarritz': 'data-ilbarritz.json',
            'chiberta': 'data-chiberta.json', 'imperatrice': 'data-imperatrice.json'}
COULEURS = {'white': 'blanc', 'yellow': 'jaune', 'blue': 'bleu', 'red': 'rouge',
            'black': 'noir', 'orange': 'orange'}


def dist_seg(p, a, b):
    ax, az = a; bx, bz = b; px, pz = p
    dx, dz = bx - ax, bz - az
    l2 = dx * dx + dz * dz or 1e-9
    t = max(0, min(1, ((px - ax) * dx + (pz - az) * dz) / l2))
    return math.hypot(px - ax - t * dx, pz - az - t * dz)


def dist_ligne(p, ligne):
    return min(dist_seg(p, ligne[i - 1], ligne[i]) for i in range(1, len(ligne)))


def simplifie(pts, tol):
    """Douglas-Peucker : garde la forme à `tol` mètres près."""
    if len(pts) < 3:
        return pts
    imax, dmax = 0, 0
    for i in range(1, len(pts) - 1):
        d = dist_seg(pts[i], pts[0], pts[-1])
        if d > dmax:
            imax, dmax = i, d
    if dmax <= tol:
        return [pts[0], pts[-1]]
    return simplifie(pts[:imax + 1], tol)[:-1] + simplifie(pts[imax:], tol)


def centre(poly):
    return [sum(p[0] for p in poly) / len(poly), sum(p[1] for p in poly) / len(poly)]


def dm(pts):
    """Mètres -> décimètres entiers (assez précis pour un GPS à quelques mètres, et plus compact)."""
    return [[round(x * 10), round(z * 10)] for x, z in pts]


def pack(cid, fichier):
    d = json.load(open(os.path.join(RACINE, fichier), encoding='utf8'))
    greens = [a['p'] for a in d['areas'] if a['k'] == 'green']
    obst = [(a['k'], a['p']) for a in d['areas'] if a['k'] in ('bunker', 'water')]
    trous = []
    for h in d['holes']:
        ligne = h['p']
        drapeau = ligne[-1]
        # green du trou : le polygone dont le centre est le plus proche du drapeau
        g = min(greens, key=lambda poly: math.dist(centre(poly), drapeau)) if greens else []
        if g and math.dist(centre(g), drapeau) > 40:
            g = []  # pas de green fiable : la montre n'affichera que le centre
        # départs : ceux du trou (champ h) ou, à défaut, le plus proche du premier point de la ligne
        deps = {}
        for t in d['tees']:
            if t.get('h') not in (None, h['n']):
                continue
            c = COULEURS.get(t['c'], t['c'])
            if t.get('h') is None and math.dist(t['p'], ligne[0]) > 120:
                continue
            if c not in deps or math.dist(t['p'], ligne[0]) < math.dist(deps[c], ligne[0]):
                deps[c] = t['p']
        # obstacles qui comptent : à moins de 35 m de la ligne de jeu
        obs = []
        for k, poly in obst:
            if dist_ligne(centre(poly), ligne) < 35 or any(dist_ligne(p, ligne) < 25 for p in poly):
                obs.append({'k': 'b' if k == 'bunker' else 'e', 'p': dm(simplifie(poly + [poly[0]], 1.0)[:-1])})
        trous.append({
            'n': h['n'], 'par': h['par'], 'hcp': h.get('hcp'),
            'l': {COULEURS.get(k, k): v for k, v in h['dist'].items()},
            'ligne': dm(ligne),
            'dr': dm([drapeau])[0],
            'g': dm(simplifie(g + [g[0]], 0.5)[:-1]) if g else [],
            'dep': {c: dm([p])[0] for c, p in deps.items()},
            'obs': obs,
        })
    return {'v': 1, 'id': cid, 'proj': d['proj'], 'u': 'dm', 'trous': trous}


def avant_centre_arriere(joueur, green, drapeau):
    """Distances (m) au point d'entrée, au drapeau et au point de sortie du green, sur la droite joueur -> drapeau."""
    jx, jz = joueur; dx, dz = drapeau[0] - jx, drapeau[1] - jz
    l = math.hypot(dx, dz) or 1e-9; ux, uz = dx / l, dz / l
    ts = []
    for i in range(len(green)):
        ax, az = green[i - 1]; bx, bz = green[i]
        ex, ez = bx - ax, bz - az
        den = ux * ez - uz * ex
        if abs(den) < 1e-9:
            continue
        t = ((ax - jx) * ez - (az - jz) * ex) / den
        s = ((ax - jx) * uz - (az - jz) * ux) / den
        if 0 <= s <= 1 and t > 0:
            ts.append(t)
    if len(ts) < 2:
        return None, l, None
    return min(ts), l, max(ts)


if __name__ == '__main__':
    os.makedirs(SORTIE, exist_ok=True)
    print(f"{'parcours':12} {'trous':>5} {'brut':>9} {'json':>9} {'gzip':>8} {'obstacles':>9}")
    for cid, f in PARCOURS.items():
        p = pack(cid, f)
        s = json.dumps(p, separators=(',', ':'), ensure_ascii=False).encode()
        z = gzip.compress(s, 9)
        open(os.path.join(SORTIE, f'{cid}.watch.json'), 'wb').write(s)
        brut = os.path.getsize(os.path.join(RACINE, f))
        nobs = sum(len(t['obs']) for t in p['trous'])
        print(f"{cid:12} {len(p['trous']):>5} {brut/1024:>8.0f}K {len(s)/1024:>8.1f}K {len(z)/1024:>7.1f}K {nobs:>9}")
    # contrôle : avant / centre / arrière depuis le départ blanc du trou 1 du Phare
    p = json.load(open(os.path.join(SORTIE, 'phare.watch.json')))
    for t in p['trous'][:3]:
        if not t['g']:
            print(f"trou {t['n']} : pas de green"); continue
        j = [v / 10 for v in t['ligne'][-2]]  # dernier point d'appui de la ligne de jeu
        g = [[x / 10, z / 10] for x, z in t['g']]; dr = [v / 10 for v in t['dr']]
        a, c, r = avant_centre_arriere(j, g, dr)
        print(f"trou {t['n']} depuis le dernier point de la ligne : avant {a and round(a)} · drapeau {round(c)} · arrière {r and round(r)} m")
