# Guide Git de base (PowerShell, Windows)

Mémo des commandes essentielles, du dépôt local jusqu'à GitHub.

---

## 0. Configuration initiale (une seule fois par machine)

```powershell
git --version
git config --global user.name "Ton Nom"
git config --global user.email "email-du-compte-JMID77@exemple.com"
git config --global init.defaultBranch main
```

La dernière commande fait que tous les futurs `git init` créent directement la branche `main` au lieu de `master`.

Vérifier la configuration : `git config --list`

---

## 1. Créer un dépôt local

```powershell
cd C:\chemin\vers\taskflow-api
git init
```

Cela crée le dossier caché `.git`, qui contient tout l'historique. Supprimer ce dossier = supprimer l'historique.

---

## 2. Le cycle de base : 3 zones

| Zone | Rôle |
|---|---|
| **Répertoire de travail** | tes fichiers tels que tu les modifies |
| **Index (staging)** | ce que tu prépares pour le prochain commit |
| **Dépôt (commits)** | l'historique enregistré |

```powershell
git status              # état actuel (à utiliser très souvent)
git add fichier.ts      # ajoute un fichier à l'index
git add .               # ajoute tout (en respectant .gitignore)
git commit -m "message" # enregistre l'index dans l'historique
```

---

## 3. Le `.gitignore`

Fichier à la racine qui liste ce que Git doit ignorer. Pour un projet NestJS, au minimum :

```
node_modules/
dist/
.env
```

À créer **avant** le premier commit. Un fichier déjà commité n'est pas retiré par le `.gitignore` ; il faut alors faire :

```powershell
git rm --cached .env
```

Fournir aussi un `.env.example` (mêmes clés que le `.env`, valeurs factices) :

```
DB_HOST=localhost
DB_PORT=5432
DB_USER=your_user
DB_PASSWORD=your_password
DB_NAME=taskflow
```

---

## 4. Premier commit

```powershell
git status
git add .
git status
git commit -m "chore: init NestJS + PostgreSQL docker"
```

Le second `git status` permet de vérifier que `.env` n'apparaît pas dans les fichiers ajoutés.

Convention de messages (Conventional Commits) :

| Préfixe | Usage |
|---|---|
| `feat:` | nouvelle fonctionnalité |
| `fix:` | correction de bug |
| `chore:` | maintenance, configuration |
| `docs:` | documentation |
| `refactor:` | réécriture sans changement de comportement |

---

## 5. Consulter l'historique et les changements

```powershell
git log --oneline                 # historique condensé
git log --oneline --graph --all   # avec les branches
git diff                          # modifications non indexées
git diff --staged                 # modifications indexées
git show                          # détail du dernier commit
```

---

## 6. Les branches

Une branche est une ligne de développement parallèle. Elle permet de travailler sur une fonctionnalité sans toucher à `main`, qui reste stable.

```powershell
git branch                    # liste des branches locales (* = branche courante)
git branch -vv                # avec le suivi distant
git switch -c feature/auth    # crée ET bascule sur une nouvelle branche
git switch main               # revient sur main
git branch -M main            # renomme la branche courante en main
git branch -d feature/auth    # supprime une branche déjà fusionnée
```

### Workflow typique

```powershell
git switch -c feature/users       # 1. créer la branche
# ... coder ...
git add .
git commit -m "feat: ajout du module users"
git switch main                   # 2. revenir sur main
git merge feature/users           # 3. fusionner
git branch -d feature/users       # 4. supprimer la branche
```

Pour la formation, une branche par phase (`feature/auth`, `feature/typeorm`...) est une bonne habitude, mais travailler directement sur `main` reste acceptable au début.

---

## 7. Relier à un dépôt distant (GitHub)

1. Sur GitHub (compte **JMID77**), créer un dépôt **vide** (sans README ni `.gitignore`), de préférence **privé**.
2. Relier et pousser :

```powershell
git remote add origin https://github.com/JMID77/taskflow-api.git
git remote -v                  # vérifie l'URL
git branch -M main
git push -u origin main
```

Le `-u` mémorise le lien entre la branche locale et `origin/main`. Ensuite, un simple `git push` suffit.

Corriger une URL erronée :

```powershell
git remote set-url origin https://github.com/JMID77/taskflow-api.git
```

---

## 8. Synchroniser avec le distant

```powershell
git push                # envoie les commits
git pull                # récupère et fusionne les commits distants
git fetch               # récupère sans fusionner
git clone <url>         # copie un dépôt distant sur la machine
```

Bonne pratique : faire un `git pull` avant de commencer à travailler, surtout si plusieurs machines sont utilisées.

---

## 9. Annuler des erreurs

```powershell
git restore fichier.ts                    # annule les modifs non indexées d'un fichier
git restore --staged fichier.ts           # retire un fichier de l'index (garde les modifs)
git commit --amend -m "nouveau message"   # corrige le dernier commit (avant push)
git revert <id-commit>                    # crée un commit qui annule un commit précédent
```

> **Attention :** `git restore fichier.ts` (sans `--staged`) est **irréversible** : les modifications sont perdues.

---

## 10. Authentification GitHub et comptes multiples

- En HTTPS, Windows mémorise **un seul compte** GitHub via le Gestionnaire d'identification.
- Une erreur `403 Permission denied to <compte>` signifie que Git s'est authentifié avec un autre compte que celui du dépôt.

Changer de compte :

```powershell
cmdkey /delete:git:https://github.com
git push -u origin main
```

Une fenêtre de connexion s'ouvre : se connecter avec le bon compte (**JMID77**).

Pour jongler durablement entre deux comptes, il faut des clés SSH distinctes. Inutile tant qu'un seul compte est utilisé.

---

## 11. Erreurs fréquentes

| Message | Cause | Solution |
|---|---|---|
| `fatal: not a git repository` | pas de `git init` dans ce dossier | `git init` |
| `src refspec main does not match any` | la branche `main` n'existe pas (souvent `master`) | `git branch -M main` |
| `Author identity unknown` | nom et e-mail non configurés | `git config --global user.name` / `user.email` |
| `403 Permission denied` | mauvais compte GitHub mémorisé | `cmdkey /delete:git:https://github.com` |
| `.env` apparaît dans `git status` | ajouté avant le `.gitignore` | `git rm --cached .env` |

---

## Routine quotidienne

```powershell
git pull                      # au début
# ... travail ...
git status
git add .
git commit -m "feat: ..."
git push                      # à la fin
```
