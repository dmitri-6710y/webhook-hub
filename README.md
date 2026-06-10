# Webhook Hub

## Подьем проекта

### 1. Переменные окружения
```
cp api/.env.example api/.env
cp web/.env.local.example web/.env.local
```

### 2. Установка зависимостей
```
make install
```

### 3. Запуск приложений
```
make up
```

## Ручной запуск (без make)
Терминал 1 – API:
cd api && npm install && npm run dev

Терминал 2 – Next.js:
cd web && npm install && npm run dev

Терминал 3 – mock-подписчик:
node scripts/mock-subscriber.js

## Mock-подписчик
Скрипт scripts/mock-subscriber.js запускает HTTP-сервер на порту 5001.

POST /deliver - всегда возвращает 200 OK, логирует полученное тело.

POST /deliver?fail=1 - возвращает 500 Internal Server Error (для теста ретраев).

## Переменные окружения (примеры)
api/.env.example:
```
API_PORT=4002
SUBSCRIBER_URL=http://localhost:5001/deliver
WEBHOOK_SIGNATURE_SECRET=optional-global-secret
```

web/.env.local.example:
```
NEXT_PUBLIC_API_URL=http://localhost:4002
```

## Хранение данных
Все данные сохраняются в JSON-файлах в папке api/data/:
- sources.json – список источников.
- events.json – все события с историей доставки.


## Примеры использования (curl)

### Создать источник
```
curl -X POST http://localhost:4002/api/sources
-H "Content-Type: application/json"
-d '{"name":"payments","secret":"s3cret","subscriberUrl":"http://localhost:5001/deliver"}'
```
Ответ 201:
```
{
    "id": "uuid",
    "name": "payments",
    "ingestUrl": "http://localhost:4002/webhooks/<uuid>",
    "hasSecret":true
}
```

<br>

### Отправить webhook
```
curl -X POST http://localhost:4002/webhooks/<SOURCE_ID>
-H "Content-Type: application/json"
-H "X-Webhook-Secret: s3cret"
-d '{"orderId":42,"amount":100}'
```

Ответ 202:
```
{
    "eventId": "uuid",
    "status": "received"
}
```
Если секрет неверный или отсутствует – 401 Unauthorized.

Если sourceId не найден – 404.

<br>

### Получить список событий
```
curl "http://localhost:4002/api/events?sourceId=<SOURCE_ID>&status=delivered&page=1&limit=20"
```
Ответ 200:
```
{
    "items": [...],
    "page": 1,
    "limit": 20,
    "total": 42
}
```

<br>

### Получить детали события
```
curl "http://localhost:4002/api/events/<EVENT_ID>"
```
Ответ 200 с полями id, sourceId, headers, body, receivedAt, delivery (статус, попытки, lastError).

<br>

### Ручной повтор доставки
```
curl -X POST http://localhost:4002/api/events/<EVENT_ID>/retry
```
Ответ 202.

<br>

## Механизм ретраев (повторных попыток)
После получения webhook API сохраняет событие и асинхронно отправляет его на subscriberUrl.

Если подписчик ответил 2xx - статус доставки становится delivered.

Если ответ не 2xx - API повторяет отправку до 3 раз.

Задержки между попытками: 1 секунда, 3 секунды, 9 секунд.

После трёх неудач статус события становится failed, в lastError записывается текст ошибки.

## Веб-панель (Next.js)
Находится по умолчанию на http://localhost:3000.

Реализовано:

- Список событий с фильтрацией по sourceId и статусу.

- Пагинация.

- Страница деталей события.

- Кнопка «Retry Delivery» – вызывает API повторной доставки. Доступна для событий со статусом failed или pending.


## Бонусы (реализованы)

### Idempotency-Key
При отправке webhook можно указать заголовок Idempotency-Key.

Если запрос с таким же ключом и тем же sourceId повторяется в течение 24 часов, API возвращает ранее созданный eventId и не создаёт новое событие.

Хранилище ключей - в памяти.

### HMAC-подпись исходящей доставки
При отправке события на subscriberUrl API добавляет заголовок X-Signature.

Алгоритм: HMAC-SHA256 от строки JSON-тела запроса.

Ключ: секрет источника, если он задан; иначе глобальная переменная WEBHOOK_SIGNATURE_SECRET из .env.

Подписчик может верифицировать подпись, вычислив HMAC тем же ключом и сравнив с заголовком.


## Что улучшил бы с большим временем
- Использовал бы постоянную очередь

- Использовал бы PostgreSQL вместо JSON-файлов для конкурентной записи и масштабирования.

- Graceful shutdown: сохранение очереди недоставленных событий на диск и восстановление после рестарта.

- Использовал бы Docker для простоты развёртывания.

- Сделал архитектуру более вертикальной если бы проект того требовал (масштаб)
