<p align="center"><img src="docs/images/slices.jpg" alt="La même forêt en huit états, du réel à gauche au dessin à droite" width="100%"></p>

<h1><img src="site/public/icon-64.png" width="44" align="top" alt=""> Afterclay</h1>

**Un skill qui apprend à votre agent IA à construire des scènes 3D qui ont l'air vraies.**
Il part d'une argile grise et ajoute une couche à la fois. Gratuit et open source.

**[Voir en direct](https://pleondev.github.io/afterclay/fr/)** · [English](README.md) · [Exemples](docs/examples.fr.md)

```bash
npx skills add pleondev/afterclay
```

Puis demandez, avec vos mots :

> *Une théière en argile qui fume, sur une vieille table, pour le haut de mon site.*

## Pourquoi ça marche

Un agent à qui on demande de la « 3D réaliste » fait tout en même temps. Si le résultat fait faux, personne ne sait pourquoi. Afterclay impose un ordre, et une image après chaque étape.

| | Couche | |
|---|---|---|
| 1 | **Forme** | juste en gris d'abord |
| 2 | **Matière** | jamais une couleur unie |
| 3 | **Lumière** | une seule source domine |
| 4 | **Reflet** | mouillé, métal et pierre se distinguent |
| 5 | **Air** | le lointain est plus pâle |
| 6 | **Mouvement** | du poids, du retard, rien de synchronisé |
| 7 | **Objectif** | à peine visible |

Un défaut appartient à la couche la plus basse où on le voit. C'est là que l'agent le corrige.

## Ce qu'il faut

| | Site, application, jeu | Image ou film |
|---|---|---|
| Blender | **non** | **oui** (gratuit, testé avec la 5.3, écrit pour la 4.2 et après) |
| Aussi | Node.js et Chrome, Edge ou Chromium | Python 3, ffmpeg, si possible une carte graphique |

**Agents.** Tout agent qui lit le format ouvert `SKILL.md`, écrit des fichiers et lance des commandes. Construit et testé avec **Claude Code**. Codex, Cursor, Gemini CLI, GitHub Copilot et OpenCode lisent le même format, mais n'ont pas encore été testés ici.

Autres installations :
- plugin Claude Code : `/plugin marketplace add pleondev/afterclay`, puis `/plugin install afterclay@afterclay`
- à la main : copier `skills/afterclay` dans le dossier de skills de votre agent.

## Des films qu'on peut mettre en pause

| Commande | Effet |
|---|---|
| `python render.py` | lance, ou reprend là où ça s'est arrêté |
| `python render.py --follow` | suivi en direct, depuis n'importe quel terminal |
| `python render.py --pause` | finit l'image en cours, puis s'arrête |
| `python render.py --view` | regarde ce qui existe déjà |
| `python render.py --download` | copie la vidéo dans Téléchargements |
| `python render.py --blender 60` | ouvre l'image 60 dans Blender, sans risque |

Une image finie n'est jamais recalculée.

## Ce qu'il fait mal

Visages, mains, poils, foules et tissus en mouvement sont difficiles en code pur. Le skill le dit avant de commencer. Vous pouvez aussi lui donner votre propre modèle glTF.

## La suite

**Réel** est la première finition. Cartoon, aquarelle, crayon et huile sont prévus sur la même argile.

## Licence

[Apache 2.0](LICENSE) : utilisable au travail, dans des jeux, dans des produits vendus. Le nom et le logo sont [protégés](TRADEMARK.md).
