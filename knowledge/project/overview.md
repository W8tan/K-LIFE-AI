---
id: project-overview
title: Описание проекта K-Life AI
status: draft
updated: 2026-11-08
reviewed_by: none
sources:
  - file:presentation/K-Life_AI_Presentation.pptx
  - file:presentation/K-Life_AI_Presentation_5slides.pptx
  - session:2026-10-27 техническое задание на презентацию
---

# K-Life AI — описание проекта

K-Life AI (외국인을 위한 AI 생활 도우미) — **концепция** мобильного приложения с многоязычным
AI-ассистентом для иностранцев, живущих в Южной Корее. Университетский проект по предмету
«Искусственный интеллект» (인공지능), факультет компьютерной инженерии (컴퓨터공학과).

## Текущий статус

Приложение **в разработке** с 2026-11-08: веб-MVP по направлению «работа и быт» (ru/ko/en),
см. [спецификацию](../../docs/superpowers/specs/2026-11-08-k-life-web-mvp-design.md) и ADR-0005.
Остальные функции ниже — проектируемые.

## Ключевые утверждения

| Утверждение | Источник | Обновлено | Статус |
|---|---|---|---|
| Продукт — концепция, ни одна функция не реализована | `session:2026-10-27 ТЗ` | 2026-11-05 | verified |
| Четыре направления: визы и иммиграция; перевод и понимание документов; работа и быт; AI-ассистент 24/7 | `file:presentation/K-Life_AI_Presentation.pptx` (слайд 4) | 2026-11-05 | draft |
| Предполагаемая архитектура AI: NLP-анализ вопроса → поиск по официальным источникам (RAG) → генерация ответа LLM → ответ со ссылкой на источник | `file:presentation/K-Life_AI_Presentation.pptx` (слайд 5) | 2026-11-05 | draft |
| Подключение источников, фильтрация документов и проверка ответов — планируемые компоненты | `file:presentation/K-Life_AI_Presentation.pptx` (слайд 5) | 2026-11-05 | draft |
| Официальные ресурсы, на которые ссылается концепция: www.hikorea.go.kr, www.immigration.go.kr, центр 1345 | `url:https://www.hikorea.go.kr`, `url:https://www.immigration.go.kr/immigration/2057/subview.do` | 2026-10-27 | verified |

Статус `draft` означает: описание взято из презентации и ещё не подтверждено владельцем проекта
как требования к реальной разработке.

## Материалы (папка `presentation/`)

- `presentation/K-Life_AI_Presentation.pptx` / `.pdf` — полная версия, 10 слайдов (корейский).
- `presentation/K-Life_AI_Presentation_5slides.pptx` / `.pdf` — короткая версия, 5 слайдов.
