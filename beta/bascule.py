#!/usr/bin/env python3
"""Bascule : la bêta (dossier beta/) devient l'app principale (racine du site).

On travaille dans beta/, on essaie avec Tee Line β, puis on lance ce script depuis la racine du dépôt :
    python3 beta/bascule.py
Il copie les fichiers de l'app à la racine en remplaçant les chemins « ../ » de la bêta, donne à l'app
principale son nom (Tee Line, sans β) et monte la version du cache (golf-phare-vNN dans sw.js) pour que
les iPhone où l'app est installée reçoivent la mise à jour. beta/ reste tel quel : c'est le canal d'essai.
Rien n'est envoyé sur GitHub : on relit, on essaie, puis on fait le commit.
"""
import os, re, shutil, sys

ICI = os.path.dirname(os.path.abspath(__file__))
RACINE = os.path.dirname(ICI)

# fichiers de l'app copiés tels quels, puis corrigés ci-dessous
STYLES = ['sauge', 'carnet', 'lisere', 'talus']  # vignettes des quatre styles de la carte
APP = ['index.html', 'clubs.js', 'compte.js', 'config.js', 'confidentialite.html', 'mesparties.js', 'nav.js',
       'parcours.js', 'parties.js', 'statistiques.js', 'vip.js', 'carte.js', 'styles.js',
       'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'] + [f'img/styles/{n}.jpg' for n in STYLES]

# dans la bêta, les données, les tracés, les polices et les bibliothèques sont un cran plus haut
CHEMINS = {
    'index.html': [('href="../fonts/fonts.css"', 'href="fonts/fonts.css"'), ('"../vendor/', '"./vendor/'),
                   ("// Version beta : les données, les tracés, les polices et les bibliothèques restent à la racine du site (../). À retirer à la bascule.\n",
                    "// Les données, les tracés, les polices et les bibliothèques sont à la racine du site.\n"),
                   ("const RACINE='../';", "const RACINE='./';"),
                   ('<title>Tee Line β</title>', '<title>Tee Line</title>'),
                   ('<meta name="apple-mobile-web-app-title" content="Tee Line β">', '<meta name="apple-mobile-web-app-title" content="Tee Line">')],
    'compte.js': [("import('../vendor/supabase.js')", "import('./vendor/supabase.js')")],
    'vip.js': [("// Version beta : les données restent à la racine du site. À retirer à la bascule.\n", "// Les données sont à la racine du site.\n"),
               ("const RACINE='../';", "const RACINE='./';")],
    'statistiques.js': [("// Version beta : les données restent à la racine du site. À retirer à la bascule.\n", "// Les données sont à la racine du site.\n"),
                        ("const RACINE='../';", "const RACINE='./';")],
    'confidentialite.html': [('href="../fonts/fonts.css"', 'href="fonts/fonts.css"')],
}

# ce que le service worker de l'app principale garde pour jouer sans réseau sur le parcours
POLICES = ['IBMPlexMono-500', 'IBMPlexMono-600', 'IBMPlexSansCondensed-500', 'IBMPlexSansCondensed-600', 'IBMPlexSansCondensed-700']
CACHE = ['./', 'index.html', 'nav.js', 'compte.js', 'clubs.js', 'parties.js', 'mesparties.js', 'statistiques.js', 'vip.js',
         'parcours.js', 'vendor/supabase.js', 'config.js', 'confidentialite.html',
         'traces/phare.svg', 'traces/ilbarritz.svg', 'traces/chiberta.svg', 'traces/imperatrice.svg',
         'fonts/fonts.css'] + [f'fonts/{p}.woff2' for p in POLICES] + \
        ['data.json', 'data-imperatrice.json', 'data-ilbarritz.json', 'data-chiberta.json',
         'vendor/three.module.min.js', 'vendor/OrbitControls.js', 'vendor/BufferGeometryUtils.js',
         'manifest.webmanifest', 'icon-192.png', 'apple-touch-icon.png', 'carte.js', 'styles.js'] + \
        [f'img/styles/{n}.jpg' for n in STYLES] + \
        [f'lidar/phare/{f}' for f in ('dem_mesh.f32', 'contours.json', 'canopy_vec.json', 'ao.png', 'greenbook.json', 'labels.json', 'bunkers.json', 'hachures.json')]


def main():
    for f in APP:
        os.makedirs(os.path.dirname(os.path.join(RACINE, f)), exist_ok=True)
        shutil.copyfile(os.path.join(ICI, f), os.path.join(RACINE, f))
    for f, regles in CHEMINS.items():
        p = os.path.join(RACINE, f); s = open(p, encoding='utf-8').read()
        for avant, apres in regles:
            if avant not in s:
                sys.exit(f'Arrêt : « {avant[:60]} » introuvable dans {f}. La bêta a changé : mettre ce script à jour.')
            s = s.replace(avant, apres)
        open(p, 'w', encoding='utf-8').write(s)
    for f in APP:
        if f.endswith(('.html', '.js')) and '../' in open(os.path.join(RACINE, f), encoding='utf-8').read():
            sys.exit(f'Arrêt : il reste un chemin « ../ » dans {f}.')
    # le manifeste : celui de la bêta, avec le nom de l'app principale
    m = open(os.path.join(ICI, 'manifest.webmanifest'), encoding='utf-8').read().replace('Tee Line β', 'Tee Line')
    open(os.path.join(RACINE, 'manifest.webmanifest'), 'w', encoding='utf-8').write(m)
    # le service worker : version du cache + 1, liste des fichiers à garder hors ligne
    manque = [f for f in CACHE if f != './' and not os.path.exists(os.path.join(RACINE, f))]
    if manque:
        sys.exit('Arrêt : fichiers absents de la racine : ' + ', '.join(manque))
    p = os.path.join(RACINE, 'sw.js'); s = open(p, encoding='utf-8').read()
    v = int(re.search(r"const C='golf-phare-v(\d+)'", s).group(1)) + 1
    debut = s.index("const C='golf-phare-v"); fin = s.index("self.addEventListener('install'")
    items = []
    for f in CACHE:
        if f.startswith('fonts/') and f.endswith('.woff2'):
            continue  # les polices passent par FONTS
        items.append(f"'{f}'")
        if f == 'fonts/fonts.css':
            items.append('...FONTS')
    polices = ','.join(f"'{p}'" for p in POLICES)
    tete = (f"const C='golf-phare-v{v}';\n"
            f"const FONTS=[{polices}].map(f=>`fonts/${{f}}.woff2`);\n"
            f"const FILES=[{','.join(items)}];\n")
    open(p, 'w', encoding='utf-8').write(s[:debut] + tete + s[fin:])
    print(f'Bascule prête : app principale = bêta, cache golf-phare-v{v}. Relire, essayer, puis commit.')


if __name__ == '__main__':
    main()
