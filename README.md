# game analytics api

Backend-сервис для обработки игровых сессий и аналитики поведения игрока. Разработан в рамках тестового задания.

## стек технологий

- node.js, nestjs
- postgresql, typeorm
- docker, docker-compose
- swagger / openapi
- jest (unit-тесты)

## архитектура

Проект построен по трёхслойной архитектуре внутри каждого модуля:

```
Controller  ->  Service  ->  Repository  ->  PostgreSQL
```

- **controller** принимает HTTP-запросы, отдаёт ответы
- **service** содержит бизнес-логику
- **repository** отвечает только за работу с базой данных

Модули:

```
src/
  sessions/      создание и получение игровых сессий
  analysis/      логика анализа, фоновая обработка
  players/       агрегированная статистика по игроку
  common/        общие типы
```

## запуск через docker

```bash
docker-compose up --build
```

Сервис поднимается на `http://localhost:3000`

Swagger документация доступна по адресу `http://localhost:3000/api/docs`

## запуск локально

```bash
cp .env.example .env
npm install
npm run start:dev
```

Требуется запущенный postgresql. Можно поднять только базу через docker:

```bash
docker-compose up postgres
```

## переменные окружения

| переменная | значение по умолчанию | описание |
|---|---|---|
| DB_HOST | localhost | хост базы данных |
| DB_PORT | 5432 | порт базы данных |
| DB_USER | postgres | пользователь |
| DB_PASSWORD | postgres | пароль |
| DB_NAME | game_analytics | название базы |
| PORT | 3000 | порт сервиса |

## api эндпоинты

### сессии

| метод | путь | описание |
|---|---|---|
| POST | /sessions | создать сессию |
| GET | /sessions/:id | получить сессию |
| POST | /sessions/:id/analyze | запустить анализ |
| GET | /sessions/:id/analysis-status | статус анализа |
| GET | /sessions/:id/analysis | результат анализа |

### игроки

| метод | путь | описание |
|---|---|---|
| GET | /players/:playerId/summary | статистика игрока |

### пример запроса

```bash
POST /sessions
```

```json
{
  "playerId": "user_123",
  "sessionId": "session_1",
  "duration": 420,
  "events": [
    { "type": "kill", "value": 1, "time": 10 },
    { "type": "death", "value": 1, "time": 20 },
    { "type": "loot", "value": 3, "time": 50 }
  ]
}
```

### пример результата анализа

```json
{
  "playStyle": "aggressive",
  "skillScore": 0.72,
  "survivability": 0.4,
  "recommendation": "Play more defensively"
}
```

## логика анализа

Анализ запускается асинхронно в фоне, не блокируя API. Если анализ уже выполнен, повторного пересчёта не происходит.

**playStyle** определяется по соотношению kills и deaths:

```
kills > deaths * 1.5   ->  aggressive
deaths > kills * 1.5   ->  passive
иначе                  ->  balanced
```

**survivability** обратно пропорционален количеству смертей:

```
1 / (1 + deaths)
```

**skillScore** считается по темпу событий и соотношению kills/deaths:

```
kdRatio * 0.6 + eventRate * 0.4
```

**recommendation** формируется на основе комбинации playStyle и survivability. Логика вынесена в отдельный метод `calculateAnalysis`, что позволяет легко заменить её на ML/AI модель без изменения остального кода.

## асинхронность

Используется простейший подход без сторонних зависимостей, fire-and-forget через встроенные Promise:

```typescript
Promise.resolve()
  .then(() => this.runAnalysis(sessionId))
  .catch(err => this.logger.error(...));

return { status: 'processing' }; // клиент получает ответ сразу
```

## логирование

Встроенный nestjs logger. Логируется:

- все HTTP-запросы с методом, путём, статус-кодом и временем ответа
- бизнес-события, создание сессии, запуск и завершение анализа
- предупреждения при 404 ошибках
- ошибки при сбое фонового анализа

Пример вывода:

```
[HTTP]           POST /sessions 201 - 8ms
[SessionsService] Session created: session_1 for player user_123
[AnalysisService] Analysis completed for session session_1
```

## тесты

```bash
npm test
```

Покрыты unit-тестами:

- бизнес-логика `SessionsService`, все сценарии включая edge cases
- логика анализа `AnalysisService`, формулы, кэширование, статусы

```
Test Suites: 2 passed
Tests:       25 passed
```

## http коды ответов

| код | когда |
|---|---|
| 201 | сессия создана |
| 202 | анализ запущен |
| 400 | невалидные входные данные |
| 404 | сессия или игрок не найдены |
| 409 | сессия с таким sessionId уже существует |
