# KeyVault

## Instructions

В настоящих Passkeys пользователь подтверждает вход на своём телефоне
(отпечатком пальца или PIN-кодом), а телефон **подписывает** подтверждение
секретным ключом. Сайт проверяет подпись и пускает пользователя.

В задании телефон заменяет внешний сервис **KeyVault**:

- KeyVault знает всех пользователей и их PIN-коды.
- Если PIN верный, KeyVault выдаёт подписанное подтверждение — `assertion`
  и `signature`.
- Ваш API проверяет подпись и выдаёт пользователю **свой** `accessToken`.

Ваш API никогда не видит PIN пользователя. Он видит только подпись KeyVault
и доверяет ей.

### Словарик

| Термин        | Что это                                                                                                                              |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `challenge`   | Случайная одноразовая строка, которую выдаёт **ваш API**. Нужна, чтобы старое подтверждение нельзя было использовать повторно.        |
| `rpId`        | Идентификатор **вашего API** (например, `team42`). Нужен, чтобы подтверждение для чужого API не подошло к вашему.                    |
| `assertion`   | Подтверждение входа от KeyVault: JSON, закодированный в base64url.                                                                   |
| `signature`   | Подпись KeyVault для строки `assertion`.                                                                                             |
| Ed25519       | Алгоритм подписи. KeyVault подписывает **приватным** ключом (он есть только у KeyVault), а вы проверяете **публичным** (он открыт всем). |
| base64url     | Base64, в котором `+` заменён на `-`, `/` на `_`, а `=` в конце убраны. Так строку можно безопасно передавать в URL и JSON.            |

### Как это работает

```mermaid
sequenceDiagram
    participant C as Клиент
    participant API as Ваш API
    participant KV as KeyVault

    C->>API: 1. POST /auth/challenge
    API-->>C: challenge, rpId
    C->>KV: 2. POST /assert (username, pin, rpId, challenge)
    KV-->>C: assertion, signature
    C->>API: 3. POST /auth/sessions (assertion, signature)
    Note over API: проверяет подпись, rpId,<br/>срок и challenge
    API-->>C: accessToken
    C->>API: 4. GET /me (Authorization: Bearer accessToken)
    API-->>C: id, username
```

Клиент — это фронтенд, Postman или автотесты. Ваш API сам в KeyVault за
подтверждением не ходит: `assertion` приносит клиент. Ваш API только один раз
скачивает у KeyVault публичный ключ, чтобы проверять подписи.

## Workflow

### Step 1 - Просим задачку у API

Клиент просит у вашего API новый `challenge`. Тело запроса не нужно.

```http
POST http://localhost:3000/auth/challenge
```

→ `201 Created`

```json
{
	"challenge": "ch_9cac3c1c432a62a5bd3cabf014e9f592",
	"rpId": "team42",
	"expiresAt": "2026-10-10T17:47:05.000Z"
}
```

Что делает ваш API:

1. Генерирует случайный `challenge`, который невозможно угадать.
2. Сохраняет его в базе вместе со сроком жизни (в эталонном решении —
   5 минут) и отметкой, что он ещё не использован.
3. Возвращает `challenge`, свой `rpId` из конфига и `expiresAt` — время
   истечения в формате ISO 8601.

### Step 2 - Идем в KeyVault и "подтверждаем вход"

Клиент отправляет в KeyVault логин, PIN и данные из Step 1.

```http
POST https://key-vault.wsk17.dev/assert
Content-Type: application/json
```

```json
{
	"username": "alice",
	"pin": "1234",
	"rpId": "team42",
	"challenge": "ch_9cac3c1c432a62a5bd3cabf014e9f592"
}
```

→ `200 OK`

```json
{
	"assertion": "eyJzdWIiOiJrdl91XzAwMSIsInVzZXJuYW1lIjoiYWxpY2UiLCJycElkIjoidGVhbTQyIiwiY2hhbGxlbmdlIjoiY2hfOWNhYzNjMWM0MzJhNjJhNWJkM2NhYmYwMTRlOWY1OTIiLCJpYXQiOjE3OTE2NTQxNDUsImV4cCI6MTc5MTY1NDIwNX0",
	"signature": "jCb3DwaMmdjsy7mXku50-FLdBiwVagGqQH1yN6t9X-hAMkW7P6cB4B99_2Sh9iBMsoL5kcZYwCT0KtF6TUG4Bw"
}
```

Ваш API в этом шаге не участвует. Если PIN неверный, KeyVault ответит `401`
(подробнее — в [справочнике](#post-assert)).

### Step 3 - Отдаем это API и получаем токен

Клиент передаёт ответ KeyVault в ваш API **без изменений**.

```http
POST http://localhost:3000/auth/sessions
Content-Type: application/json
```

```json
{
	"assertion": "eyJzdWIiOiJrdl91XzAwMSIs...",
	"signature": "jCb3DwaMmdjsy7mXku50..."
}
```

→ `201 Created`

```json
{
	"accessToken": "033864fe77b534226b7bf349129e5cf2e2cb3b5ae7c519b6f5ef96a01e03991a",
	"user": {
		"id": 1,
		"username": "alice"
	}
}
```

Что делает ваш API — проверяет всё **по порядку**:

| #   | Проверка                                                                                             | Ответ |
| --- | ---------------------------------------------------------------------------------------------------- | ----- |
| 0   | В теле есть `assertion` и `signature`, обе — непустые строки                                         | `400` `Validation failed` |
| 1   | `signature` — верная подпись строки `assertion` публичным ключом KeyVault ([как проверить](#проверка-подписи-в-коде)) | `401` `Invalid signature` |
| 2   | `assertion` декодируется из base64url в JSON со всеми полями ([структура](#assertion))                | `401` `Invalid assertion` |
| 3   | `rpId` из assertion совпадает с `rpId` вашего API                                                    | `401` `Assertion was issued for another rpId` |
| 4   | `exp` из assertion ещё не наступил (сравнивайте с текущим временем в **секундах**)                    | `401` `Assertion expired` |
| 5   | `challenge` из assertion выдан вашим API, не истёк и **ещё не использован**. Сразу пометьте его использованным | `401` `Challenge is invalid, expired or already used` |
| 6   | Пользователь с `username` из assertion есть в вашей базе                                             | `401` `User not found` |

Тексты ошибок, формат ответа `400` и порядок проверок должны совпадать один в
один — полная спецификация эндпоинтов в `INSTRUCTIONS_RU.md`.

Если все проверки прошли, сгенерируйте случайный `accessToken`, сохраните его
в базе вместе с `user.id` и верните клиенту.

> **Совет.** Помечайте `challenge` использованным только после проверок 1–4.
> Тогда злоумышленник с поддельной подписью не «сожжёт» чужой challenge, и
> честный пользователь сможет войти с ним, когда получит новое подтверждение
> в KeyVault.

> **Почему важна проверка 5.** Если её пропустить, перехваченный однажды
> `assertion` можно будет отправлять снова и снова, пока не наступит `exp`.

### Step 4 - Работаем как обычно через сгенерированный токен

Дальше клиент ходит в ваш API с `accessToken` в заголовке `Authorization`.

```http
GET http://localhost:3000/me
Authorization: Bearer 033864fe77b534226b7bf349129e5cf2e2cb3b5ae7c519b6f5ef96a01e03991a
```

→ `200 OK`

```json
{
	"id": 1,
	"username": "alice"
}
```

Если заголовка нет или токен неизвестен — `401` `{ "message": "Unauthenticated" }`.

## Справочник KeyVault

- Base URL: `https://key-vault.wsk17.dev`
- OpenAPI-спецификация: [`key-vault.openapi.yaml`](./key-vault.openapi.yaml)
- Все ошибки приходят в JSON и всегда содержат поле `message`.

### Тестовые пользователи

| username | pin  |
| -------- | ---- |
| alice    | 1234 |
| bob      | 5678 |
| charlie  | 1111 |
| diana    | 2024 |
| eve      | 0000 |

### GET /public-key

Публичный ключ, которым проверяются все подписи KeyVault. Ключ не меняется:
его можно скачать один раз при старте API или сохранить в конфиг.

→ `200 OK`

```json
{
	"algorithm": "Ed25519",
	"publicKeyPem": "-----BEGIN PUBLIC KEY-----\nMCowBQYDK2VwAyEAR8MUK1ODsSKrW5D8IfPABTk4N0JZ6znAwQUhibiPhow=\n-----END PUBLIC KEY-----\n",
	"publicKeyRaw": "R8MUK1ODsSKrW5D8IfPABTk4N0JZ6znAwQUhibiPhow="
}
```

Ключ отдаётся в двух форматах — берите тот, что удобнее вашему языку:

- `publicKeyPem` — формат PEM (Node.js, Python, OpenSSL);
- `publicKeyRaw` — те же 32 байта ключа в обычном base64 (PHP `sodium`).

> Значения выше — пример. Ключ сервера `https://key-vault.wsk17.dev` будет
> другим, всегда берите его из `GET /public-key`.

### POST /assert

Пользователь подтверждает действие PIN-кодом: вход (challenge из
`POST /auth/challenge`) или подпись документа (challenge из
`POST /documents/{id}/signatures/challenge`, см. `INSTRUCTIONS_RU.md`).

| Поле        | Тип    | Обязательное | Описание                                       |
| ----------- | ------ | ------------ | ---------------------------------------------- |
| `username`  | string | да           | Имя пользователя                               |
| `pin`       | string | да           | PIN-код пользователя                           |
| `rpId`      | string | да           | `rpId` вашего API из Step 1, до 64 символов    |
| `challenge` | string | да           | challenge, выданный вашим API, до 256 символов |

| Код   | Когда                                    | Тело                                                     |
| ----- | ---------------------------------------- | -------------------------------------------------------- |
| `200` | PIN верный                               | `{ "assertion": "...", "signature": "..." }`             |
| `400` | Не хватает полей или они неверного типа  | `{ "message": "Validation failed", "errors": [...] }`    |
| `401` | Неверный `username` или `pin`            | `{ "message": "Invalid username or PIN" }`               |

Пример ответа `400`: в `errors` перечислены все поля с ошибками.

```json
{
	"message": "Validation failed",
	"errors": [
		{ "path": "body.pin", "message": "Invalid input: expected string, received undefined" }
	]
}
```

Для любого неизвестного пути KeyVault отвечает `404` `{ "message": "Not Found" }`.

### Assertion

`assertion` — это JSON, закодированный в base64url. Assertion из Step 2 после
декодирования выглядит так:

```json
{
	"sub": "kv_u_001",
	"username": "alice",
	"rpId": "team42",
	"challenge": "ch_9cac3c1c432a62a5bd3cabf014e9f592",
	"iat": 1791654145,
	"exp": 1791654205
}
```

| Поле        | Тип     | Описание                                                       |
| ----------- | ------- | -------------------------------------------------------------- |
| `sub`       | string  | ID пользователя внутри KeyVault. Вашему API он не нужен        |
| `username`  | string  | Имя пользователя — по нему ищите пользователя в своей базе     |
| `rpId`      | string  | `rpId`, который клиент передал в `/assert`                     |
| `challenge` | string  | `challenge`, который клиент передал в `/assert`                |
| `iat`       | integer | Время выдачи — unix-время в **секундах**                        |
| `exp`       | integer | Время истечения — unix-время в секундах, всегда `iat + 60`      |

> **Важно.** `signature` — это подпись **самой строки `assertion`**, как она
> пришла от KeyVault (ещё закодированной). Проверяйте подпись до того, как
> декодировать строку, и не собирайте JSON заново: после пересборки байты
> будут другими и подпись не сойдётся.

`signature` — это 64 байта подписи Ed25519, закодированные в base64url.

## Проверка подписи в коде

PHP (расширение `sodium`, в PHP 7.2+ встроено; если функция не найдена —
включите `extension=sodium` в `php.ini`):

```php
// base64url → обычный base64 → байты
function base64url_decode(string $value): string
{
    return base64_decode(strtr($value, '-_', '+/'));
}

$publicKey = base64_decode($publicKeyRaw);            // 32 байта из GET /public-key
$signatureBytes = base64url_decode($signature);        // 64 байта подписи

// Проверяем подпись строки $assertion как есть
if (!sodium_crypto_sign_verify_detached($signatureBytes, $assertion, $publicKey)) {
    // подпись неверная → 401
}

// Только после проверки подписи читаем содержимое
$payload = json_decode(base64url_decode($assertion), true);
```

Node.js:

```js
import { createPublicKey, verify } from 'node:crypto'

const publicKey = createPublicKey(publicKeyPem) // из GET /public-key

// Проверяем подпись строки assertion как есть
const isValid = verify(null, Buffer.from(assertion), publicKey, Buffer.from(signature, 'base64url'))
if (!isValid) {
	// подпись неверная → 401
}

// Только после проверки подписи читаем содержимое
const payload = JSON.parse(Buffer.from(assertion, 'base64url').toString('utf8'))
```

### Пример для самопроверки

Проверьте свой код на этих данных, не запуская KeyVault. Пример подписан
**тем же ключом**, что указан в `publicKeyRaw` ниже, — используйте именно его.

```text
publicKeyRaw = R8MUK1ODsSKrW5D8IfPABTk4N0JZ6znAwQUhibiPhow=
assertion    = eyJzdWIiOiJrdl91XzAwMSIsInVzZXJuYW1lIjoiYWxpY2UiLCJycElkIjoidGVhbTQyIiwiY2hhbGxlbmdlIjoiY2hfOWNhYzNjMWM0MzJhNjJhNWJkM2NhYmYwMTRlOWY1OTIiLCJpYXQiOjE3OTE2NTQxNDUsImV4cCI6MTc5MTY1NDIwNX0
signature    = jCb3DwaMmdjsy7mXku50-FLdBiwVagGqQH1yN6t9X-hAMkW7P6cB4B99_2Sh9iBMsoL5kcZYwCT0KtF6TUG4Bw
```

- С этими значениями проверка подписи должна вернуть **`true`**.
- Замените первый символ `signature` на `A`
  (`ACb3DwaMmdjsy7mXku50-...`) — проверка должна вернуть **`false`**.

Срок `exp` у этого примера давно истёк, поэтому целиком `POST /auth/sessions`
с ним не пройдёт. Он нужен только для проверки подписи.
