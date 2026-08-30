# Владение файлами WishList

PM проверяет перед parallel: **один файл - один writer**.

Режим фичи: **shared-contract**.

## Allowed paths (запись)

| Агент | Allowed paths |
|-------|---------------|
| architect-1 | `contracts/**`, `README.md` (только skeleton структуры) |
| designer-1 | `contracts/ui.md` - секции `## UX / flows`, `## Layout` |
| designer-2 | `contracts/ui.md` - секции `## Design tokens`, `## Visual / components`; опционально `contracts/design-tokens.md` если вынесут tokens |
| copywriter-1 | `content/labels.ts`, `contracts/copy.md` - секция `## Ключи (labels)` |
| copywriter-2 | `content/errors.ts`, `contracts/copy.md` - секция `## Сообщения об ошибках` |
| backend-2 | `backend/**/models.py`, `backend/**/migrations/**`, `backend/apps/accounts/models.py`, `backend/apps/wishlists/models.py`, `backend/apps/wishlists/admin.py`, `backend/apps/**/apps.py` |
| backend-1 | `backend/apps/**/api.py`, `backend/apps/**/schemas.py`, `backend/apps/**/views.py`, `backend/apps/**/urls.py`, `backend/apps/**/services/**`, `backend/apps/parsing/**`, `backend/apps/**/management/commands/**`, `backend/config/urls.py`, `backend/config/api.py` |
| frontend-1 | `frontend/app/**`, `frontend/middleware.ts` |
| frontend-2 | `frontend/components/**`, `frontend/hooks/**`, `frontend/lib/**`, `frontend/styles/**` |
| devops-1 | `backend/requirements.txt`, `backend/requirements-*.txt`, `frontend/package.json`, `frontend/package-lock.json`, `frontend/pnpm-lock.yaml`, `frontend/next.config.*`, `frontend/tsconfig.json`, `frontend/postcss.config.*`, `frontend/tailwind.config.*`, `.env.example`, `docker-compose.yml`, `Dockerfile*`, `backend/manage.py`, `backend/config/settings*.py`, `README.md` (run/install секции), `.gitignore` |
| qa-1 | readonly - тесты сценариев, без записи в repo (или только `contracts/qa-notes.md` если PM разрешит) |
| verifier | readonly - audit |

**Запрещено:** зоны вроде «shared types», «весь backend/», «client/» без glob.

## Shared files (один writer)

| Файл / glob | Единственный writer | Остальные |
|-------------|---------------------|-----------|
| `contracts/architecture.md` | architect-1 | read |
| `contracts/api.md` | architect-1 | read; backend уточнения через PM |
| `contracts/ui.md` | designer-1 + designer-2 по секциям (sequential или section-lock) | read |
| `contracts/copy.md` | copywriter-1 / copywriter-2 по секциям | architect задал каркас |
| `contracts/ownership.md` | architect-1 | PM/verifier read |
| `content/labels.ts` | copywriter-1 | frontend import only |
| `content/errors.ts` | copywriter-2 | frontend import only |
| `frontend/package.json` | devops-1 | никто больше |
| `backend/requirements.txt` | devops-1 | никто больше |
| `.env.example` | devops-1 | никто больше |
| `backend/config/settings*.py` | devops-1 | backend-1/2 читают; нужные флаги - запрос к devops |
| `frontend/lib/types.ts` | frontend-2 | sync с `contracts/api.md` |
| `README.md` | devops-1 (run docs); architect-1 только первичный skeleton структуры | |

## Parallel-safe матрица Phase 2

| Волна | Агенты | Parallel? | Почему |
|-------|--------|-----------|--------|
| A | designer-1, copywriter-1, copywriter-2, devops-1 | да* | разные файлы; copywriters - разные `content/*`; designer-1 только flows/layout в ui.md |
| A' | designer-2 | после designer-1 **или** строго только tokens-секции | оба трогают `contracts/ui.md` - sequential предпочтительно |
| B | backend-2 | да (после/параллельно A) | models first |
| C | backend-1 | после backend-2 | API опирается на models |
| D | frontend-1, frontend-2 | после B+C + copy keys + ui tokens | разные globs - parallel ok |
| E | qa-1 | после D | readonly |
| F | verifier | после E | ownership audit |

\* Если designer-1 и designer-2 в одной волне - **не parallel** на `contracts/ui.md`: сначала designer-1 (flows/layout), потом designer-2 (tokens/visual).

## Режимы

| Режим | Когда |
|-------|-------|
| shared-contract | эта фича: общий `contracts/*`, агенты читают артефакты |
| split | разные файлы в parallel (frontend-1 \|\| frontend-2) |

## Правила конфликтов

- Два parallel subagents на один файл - запрещено
- `contracts/ui.md` - section ownership, по умолчанию sequential designer-1 -> designer-2
- `contracts/copy.md` - copywriter-1 и copywriter-2 правят разные секции; при сомнении - sequential
- PM после каждого worker: `git diff --name-only` vs эта таблица
- Violation -> `needs-review`

## Enforcement

```
git diff --name-only
       |
сравнить с ownership.md + Allowed files Task prompt
       |
violation -> needs-review
```

Verifier в финале: FAIL при любом файле вне Allowed paths агента.
