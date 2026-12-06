# Docker Compose : arrêter, supprimer et relancer

Toutes les commandes se lancent depuis le dossier qui contient le fichier `docker-compose.yml`.

## Arrêter et supprimer conteneurs, réseaux et volumes

```powershell
docker compose down -v
```

L'option `-v` supprime les volumes nommés déclarés dans le fichier compose. Les données (base de données, par exemple) sont alors **définitivement perdues**.

Pour arrêter et supprimer **sans toucher aux volumes** :

```powershell
docker compose down
```

## Relancer avec le nouveau fichier compose

```powershell
docker compose up -d
```

Si le compose construit une image locale (présence de `build:`), ajouter `--build` :

```powershell
docker compose up -d --build
```

## Tout en une fois

```powershell
docker compose down -v; docker compose up -d --build
```

## Supprimer un volume à la main

À utiliser si `down -v` n'a pas supprimé le volume (service ou projet renommé, volume déclaré `external`).

```powershell
docker volume ls
docker volume rm nom-du-volume
```

Un volume ne peut être supprimé que si aucun conteneur ne l'utilise, même arrêté.

Pour nettoyer tous les volumes inutilisés :

```powershell
docker volume prune
```

> **Attention :** `prune` supprime **tous** les volumes inutilisés de la machine, pas seulement ceux de ce projet.

## Supprimer les conteneurs orphelins

Conteneurs d'un ancien compose (services retirés ou renommés) :

```powershell
docker compose down -v --remove-orphans
```

## Vérifier l'état

```powershell
docker compose ps
docker compose logs -f
```

## Rappel de prudence

`-v` efface définitivement les données du volume. En cas de doute :

1. Lancer `docker compose down` (sans `-v`).
2. Vérifier avec `docker volume ls`.
3. Supprimer le volume ensuite avec `docker volume rm`.
