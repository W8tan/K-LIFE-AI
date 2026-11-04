# Оркестратор разработки

Решение: [ADR-0004](../knowledge/architecture/decisions/ADR-0004-dev-orchestrator.md).
Код: [scripts/orchestrator.py](../scripts/orchestrator.py), настройки: [agents/orchestrator.json](../agents/orchestrator.json).

Оркестратор автоматизирует [цикл задачи агента](agent-workflow.md): берёт задачу из `tasks/`,
запускает агента в отдельной ветке и папке, проверяет результат и делает коммит.
**Push, merge и Pull Request он не делает** — это остаётся за владельцем.

## Как это работает

```
tasks/<id>.md (status: ready)
      │
      ▼
1. Выбор        задача ready, зависимости влиты в main, нет пересечения файлов с невлитыми задачами
2. Изоляция     ветка <type>/<agent>-<id> + git worktree в data/worktrees/<id>
3. Агент        промпт (правила + задача) передаётся через stdin, например в `claude -p`
4. Границы      изменены только файлы из `files` задачи? Ничего не изменено — провал
5. Проверки     validate.py и тесты запускает оркестратор, а не агент
6. Повтор       при провале агент получает вывод ошибок и новую попытку (до max_attempts)
7. Фиксация     handoff/<дата>-<agent>-<id>.md + коммит в ветке задачи
8. История      таблица orchestrator_runs в data/k-life.db, лог в data/orchestrator/logs/
      │
      ▼
Владелец: ревью ветки → push → Pull Request → merge
```

## Состояния задачи

| Состояние | Значение | Что делать |
|---|---|---|
| `draft` | Черновик, не запускается | Поставить `status: ready` и закоммитить в `main` |
| `ready` | Можно запускать | `run` |
| `blocked` | Ждёт merge зависимостей или пересекается по файлам с невлитой задачей | Влить нужные ветки |
| `running` | Запуск не завершён | Подождать; если процесс упал — `reset` |
| `failed` | Агент не справился за `max_attempts` | Посмотреть лог и worktree, уточнить задачу, `reset`, снова `run` |
| `review` | Коммит готов в ветке, ждёт владельца | Ревью, push, PR, merge |
| `done` | Ветка влита в `main` | — |
| `invalid` | Ошибка в файле задачи или агент не проверен | Исправить по сообщению |
| `cancelled` | Отменена | — |

## Команды

```bash
uv run python scripts/orchestrator.py list
uv run python scripts/orchestrator.py run --dry-run
uv run python scripts/orchestrator.py run
uv run python scripts/orchestrator.py run --task <id>
uv run python scripts/orchestrator.py run --all
uv run python scripts/orchestrator.py reset <id>
```

- `run` без параметров выполняет одну следующую готовую задачу (по алфавиту id).
- `run --dry-run` ничего не меняет: показывает ветку, команду агента и полный промпт.
- `reset` удаляет worktree и ветку проваленной задачи. Для успешной невлитой задачи нужен `--force`
  (результат будет потерян).

## Как поставить задачу

1. Скопировать [tasks/_template.md](../tasks/_template.md) в `tasks/<id>.md` и заполнить.
2. Поле `files` — как можно уже: только файлы, которые действительно нужно менять.
   Шаблоны fnmatch, `*` совпадает и с `/` (`docs/*` разрешает всё внутри `docs/`).
3. В «Критерии готовности» — проверяемые условия.
4. Поставить `status: ready`, **закоммитить в `main`** (worktree создаётся от `main`,
   незакоммиченную задачу оркестратор не увидит).
5. `run --dry-run`, затем `run`.

## Безопасность

- Агент запускается без интерактивного подтверждения. Для Claude Code используется
  `--permission-mode acceptEdits` и явный список `--allowedTools` (чтение, правка файлов,
  `git status/diff/log`); `git push`, `commit`, `checkout`, `merge`, `reset` и веб-инструменты
  запрещены через `--disallowedTools`. `bypassPermissions` не используется (это проверяет тест).
- Даже если агент нарушит ограничения, оркестратор не примет изменения вне `files`
  и ничего не отправит в GitHub (тест `test_never_pushes`).
- Ключи и токены не хранятся в настройках: Claude Code использует свою авторизацию.

## Подключение другого агента

1. Агент должен иметь `status: verified` в [agents/registry.json](../agents/registry.json).
2. Добавить в `agents/orchestrator.json` → `agents` команду, которая читает промпт из stdin
   и работает в текущей папке. Плейсхолдер `{python}` заменяется на текущий интерпретатор.
3. Сделать пробный запуск на простой задаче.

## Ограничения первой версии

- Задачи выполняются последовательно, параллельного запуска нет.
- Оркестратор не разбивает большие задачи на подзадачи: задачи ставит человек.
- Реальный запуск с Claude Code проверяется отдельно (тесты используют подставного агента).
