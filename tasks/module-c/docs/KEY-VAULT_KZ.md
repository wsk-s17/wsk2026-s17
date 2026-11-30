# KeyVault

## Instructions

Нағыз Passkeys-те пайдаланушы кіруді өз телефонында растайды
(саусақ ізімен немесе PIN-кодпен), ал телефон растауды құпия кілтпен
**қолтаңбамен бекітеді**. Сайт қолтаңбаны тексеріп, пайдаланушыны кіргізеді.

Тапсырмада телефонның орнын **KeyVault** сыртқы сервисі алмастырады:

- KeyVault барлық пайдаланушыларды және олардың PIN-кодтарын біледі.
- Егер PIN дұрыс болса, KeyVault қолтаңбамен бекітілген растауды береді — `assertion`
  және `signature`.
- Сіздің API қолтаңбаны тексеріп, пайдаланушыға **өзінің** `accessToken`-ін береді.

Сіздің API пайдаланушының PIN-ін ешқашан көрмейді. Ол тек KeyVault қолтаңбасын көреді
және оған сенеді.

### Шағын сөздік

| Термин        | Бұл не                                                                                                                              |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `challenge`   | **Сіздің API** беретін кездейсоқ бір реттік жол. Ескі растауды қайта пайдалану мүмкін болмауы үшін қажет.        |
| `rpId`        | **Сіздің API**-дің идентификаторы (мысалы, `team42`). Басқа API-ге арналған растау сіздің API-ге жарамауы үшін қажет.                    |
| `assertion`   | KeyVault-тан келген кіру растауы: base64url-де кодталған JSON.                                                                   |
| `signature`   | `assertion` жолына арналған KeyVault қолтаңбасы.                                                                                             |
| Ed25519       | Қолтаңба алгоритмі. KeyVault **жабық** кілтпен қол қояды (ол тек KeyVault-та бар), ал сіз **ашық** кілтпен тексересіз (ол барлығына қолжетімді). |
| base64url     | `+` таңбасы `-` таңбасына, `/` таңбасы `_` таңбасына ауыстырылған, ал соңындағы `=` таңбалары алынып тасталған Base64. Осылайша жолды URL мен JSON ішінде қауіпсіз беруге болады.            |

### Бұл қалай жұмыс істейді

```mermaid
sequenceDiagram
    participant C as Клиент
    participant API as Сіздің API
    participant KV as KeyVault

    C->>API: 1. POST /auth/challenge
    API-->>C: challenge, rpId
    C->>KV: 2. POST /assert (username, pin, rpId, challenge)
    KV-->>C: assertion, signature
    C->>API: 3. POST /auth/sessions (assertion, signature)
    Note over API: қолтаңбаны, rpId-ді,<br/>мерзімді және challenge-ді тексереді
    API-->>C: accessToken
    C->>API: 4. GET /me (Authorization: Bearer accessToken)
    API-->>C: id, username
```

Клиент — бұл фронтенд, Postman немесе автотесттер. Сіздің API растау үшін KeyVault-қа
өзі бармайды: `assertion`-ді клиент әкеледі. Сіздің API қолтаңбаларды тексеру үшін
KeyVault-тан ашық кілтті тек бір рет жүктеп алады.

## Workflow

### Step 1 - API-ден тапсырма сұраймыз

Клиент сіздің API-ден жаңа `challenge` сұрайды. Сұраныс денесі қажет емес.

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

Сіздің API не істейді:

1. Болжау мүмкін емес кездейсоқ `challenge` генерациялайды.
2. Оны дерекқорда әрекет ету мерзімімен (эталондық шешімде —
   5 минут) және оның әлі пайдаланылмағаны туралы белгімен бірге сақтайды.
3. `challenge`-ді, конфигтен алынған өзінің `rpId`-ін және `expiresAt` — ISO 8601
   форматындағы аяқталу уақытын қайтарады.

### Step 2 - KeyVault-қа барып, "кіруді растаймыз"

Клиент KeyVault-қа логинді, PIN-ді және Step 1-ден алынған деректерді жібереді.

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

Сіздің API бұл қадамға қатыспайды. Егер PIN қате болса, KeyVault `401` жауабын береді
(толығырақ — [анықтамалықта](#post-assert)).

### Step 3 - Мұны API-ге береміз және токен аламыз

Клиент KeyVault жауабын сіздің API-ге **өзгеріссіз** жібереді.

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

Сіздің API не істейді — барлығын **ретімен** тексереді:

| #   | Тексеру                                                                                             | Жауап |
| --- | ---------------------------------------------------------------------------------------------------- | ----- |
| 0   | Денеде `assertion` және `signature` бар, екеуі де — бос емес жолдар                                         | `400` `Validation failed` |
| 1   | `signature` — KeyVault ашық кілтімен тексерілетін `assertion` жолының дұрыс қолтаңбасы ([қалай тексеру керек](#кодтағы-қолтаңбаны-тексеру)) | `401` `Invalid signature` |
| 2   | `assertion` base64url-ден барлық өрістері бар JSON-ға декодталады ([құрылымы](#assertion))                | `401` `Invalid assertion` |
| 3   | assertion ішіндегі `rpId` сіздің API-дің `rpId`-імен сәйкес келеді                                                    | `401` `Assertion was issued for another rpId` |
| 4   | assertion ішіндегі `exp` әлі келген жоқ (ағымдағы уақытпен **секундтарда** салыстырыңыз)                    | `401` `Assertion expired` |
| 5   | assertion ішіндегі `challenge` сіздің API-мен берілген, мерзімі өтпеген және **әлі пайдаланылмаған**. Оны бірден пайдаланылған деп белгілеңіз | `401` `Challenge is invalid, expired or already used` |
| 6   | assertion ішіндегі `username` бар пайдаланушы сіздің дерекқорыңызда бар                                             | `401` `User not found` |

Қате мәтіндері, `400` жауабының форматы және тексерулер реті дәлме-дәл
сәйкес келуі тиіс — эндпоинттердің толық спецификациясы `INSTRUCTIONS_RU.md` ішінде.

Егер барлық тексерулер сәтті өтсе, кездейсоқ `accessToken` генерациялаңыз, оны
дерекқорда `user.id`-пен бірге сақтаңыз және клиентке қайтарыңыз.

> **Кеңес.** `challenge`-ді тек 1–4 тексерулерден кейін ғана пайдаланылған деп белгілеңіз.
> Сонда жалған қолтаңбасы бар қаскүнем бөтен challenge-ді «күйдіріп», яғни жарамсыз ете алмайды, ал
> адал пайдаланушы KeyVault-тан жаңа растау алған кезде онымен
> кіре алады.

> **5-тексеру неліктен маңызды.** Егер оны өткізіп жіберсеңіз, бір рет ұсталып алынған
> `assertion`-ді `exp` келгенге дейін қайта-қайта жіберуге болады.

### Step 4 - Генерацияланған токен арқылы әдеттегідей жұмыс істейміз

Бұдан әрі клиент сіздің API-ге `Authorization` тақырыбында `accessToken`-пен жүгінеді.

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

Егер тақырып болмаса немесе токен белгісіз болса — `401` `{ "message": "Unauthenticated" }`.

## KeyVault анықтамалығы

- Base URL: `https://key-vault.wsk17.dev`
- OpenAPI-спецификациясы: [`key-vault.openapi.yaml`](./key-vault.openapi.yaml)
- Барлық қателер JSON түрінде келеді және әрқашан `message` өрісін қамтиды.

### Тестілік пайдаланушылар

| username | pin  |
| -------- | ---- |
| alice    | 1234 |
| bob      | 5678 |
| charlie  | 1111 |
| diana    | 2024 |
| eve      | 0000 |

### GET /public-key

KeyVault-тың барлық қолтаңбалары тексерілетін ашық кілт. Кілт өзгермейді:
оны API іске қосылған кезде бір рет жүктеп алуға немесе конфигте сақтауға болады.

→ `200 OK`

```json
{
	"algorithm": "Ed25519",
	"publicKeyPem": "-----BEGIN PUBLIC KEY-----\nMCowBQYDK2VwAyEAR8MUK1ODsSKrW5D8IfPABTk4N0JZ6znAwQUhibiPhow=\n-----END PUBLIC KEY-----\n",
	"publicKeyRaw": "R8MUK1ODsSKrW5D8IfPABTk4N0JZ6znAwQUhibiPhow="
}
```

Кілт екі форматта беріледі — өз тіліңізге ыңғайлысын алыңыз:

- `publicKeyPem` — PEM форматы (Node.js, Python, OpenSSL);
- `publicKeyRaw` — кілттің сол 32 байты кәдімгі base64 форматында (PHP `sodium`).

> Жоғарыдағы мәндер — мысал. `https://key-vault.wsk17.dev` серверінің кілті
> басқа болады, оны әрқашан `GET /public-key` арқылы алыңыз.

### POST /assert

Пайдаланушы әрекетті PIN-кодпен растайды: кіру (challenge
`POST /auth/challenge` арқылы алынады) немесе құжатқа қол қою (challenge
`POST /documents/{id}/signatures/challenge` арқылы алынады, `INSTRUCTIONS_RU.md` қараңыз).

| Өріс        | Түрі    | Міндетті | Сипаттамасы                                       |
| ----------- | ------ | ------------ | ---------------------------------------------- |
| `username`  | string | иә           | Пайдаланушы аты                               |
| `pin`       | string | иә           | Пайдаланушының PIN-коды                           |
| `rpId`      | string | иә           | Step 1-ден алынған сіздің API-дің `rpId`-і, 64 таңбаға дейін    |
| `challenge` | string | иә           | Сіздің API берген challenge, 256 таңбаға дейін |

| Код   | Қашан                                    | Дене                                                     |
| ----- | ---------------------------------------- | -------------------------------------------------------- |
| `200` | PIN дұрыс                               | `{ "assertion": "...", "signature": "..." }`             |
| `400` | Өрістер жетіспейді немесе олардың түрі қате  | `{ "message": "Validation failed", "errors": [...] }`    |
| `401` | `username` немесе `pin` қате            | `{ "message": "Invalid username or PIN" }`               |

`400` жауабының мысалы: `errors` ішінде қатесі бар барлық өрістер тізбеленген.

```json
{
	"message": "Validation failed",
	"errors": [
		{ "path": "body.pin", "message": "Invalid input: expected string, received undefined" }
	]
}
```

Кез келген белгісіз жол үшін KeyVault `404` `{ "message": "Not Found" }` жауабын береді.

### Assertion

`assertion` — бұл base64url-де кодталған JSON. Step 2-ден алынған assertion
декодталғаннан кейін былай көрінеді:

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

| Өріс        | Түрі     | Сипаттамасы                                                       |
| ----------- | ------- | -------------------------------------------------------------- |
| `sub`       | string  | KeyVault ішіндегі пайдаланушы ID-і. Сіздің API-ге ол қажет емес        |
| `username`  | string  | Пайдаланушы аты — пайдаланушыны өз дерекқорыңыздан осы бойынша іздеңіз     |
| `rpId`      | string  | Клиент `/assert`-ке жіберген `rpId`                     |
| `challenge` | string  | Клиент `/assert`-ке жіберген `challenge`                |
| `iat`       | integer | Берілген уақыты — **секундтардағы** unix-уақыт                        |
| `exp`       | integer | Аяқталу уақыты — секундтардағы unix-уақыт, әрқашан `iat + 60`      |

> **Маңызды.** `signature` — бұл KeyVault-тан қалай келсе, солай (әлі кодталған күйдегі)
> **`assertion` жолының өзінің** қолтаңбасы. Қолтаңбаны жолды декодтамас бұрын
> тексеріңіз және JSON-ды қайта жинамаңыз: қайта жинағаннан кейін байттар
> басқа болады және қолтаңба сәйкес келмейді.

`signature` — бұл base64url-де кодталған Ed25519 қолтаңбасының 64 байты.

## Кодтағы қолтаңбаны тексеру

PHP (`sodium` кеңейтімі, PHP 7.2+ нұсқасында кірістірілген; егер функция табылмаса —
`php.ini` ішінде `extension=sodium` қосыңыз):

```php
// base64url → кәдімгі base64 → байттар
function base64url_decode(string $value): string
{
    return base64_decode(strtr($value, '-_', '+/'));
}

$publicKey = base64_decode($publicKeyRaw);            // GET /public-key арқылы алынған 32 байт
$signatureBytes = base64url_decode($signature);        // қолтаңбаның 64 байты

// $assertion жолының қолтаңбасын сол күйінде тексереміз
if (!sodium_crypto_sign_verify_detached($signatureBytes, $assertion, $publicKey)) {
    // қолтаңба қате → 401
}

// Мазмұнын тек қолтаңба тексерілгеннен кейін ғана оқимыз
$payload = json_decode(base64url_decode($assertion), true);
```

Node.js:

```js
import { createPublicKey, verify } from 'node:crypto'

const publicKey = createPublicKey(publicKeyPem) // GET /public-key арқылы алынған

// assertion жолының қолтаңбасын сол күйінде тексереміз
const isValid = verify(null, Buffer.from(assertion), publicKey, Buffer.from(signature, 'base64url'))
if (!isValid) {
	// қолтаңба қате → 401
}

// Мазмұнын тек қолтаңба тексерілгеннен кейін ғана оқимыз
const payload = JSON.parse(Buffer.from(assertion, 'base64url').toString('utf8'))
```

### Өзін-өзі тексеруге арналған мысал

KeyVault-ты іске қоспай-ақ, өз кодыңызды осы деректермен тексеріңіз. Мысал төмендегі
`publicKeyRaw` ішінде көрсетілген **сол кілтпен** қол қойылған, — дәл соны пайдаланыңыз.

```text
publicKeyRaw = R8MUK1ODsSKrW5D8IfPABTk4N0JZ6znAwQUhibiPhow=
assertion    = eyJzdWIiOiJrdl91XzAwMSIsInVzZXJuYW1lIjoiYWxpY2UiLCJycElkIjoidGVhbTQyIiwiY2hhbGxlbmdlIjoiY2hfOWNhYzNjMWM0MzJhNjJhNWJkM2NhYmYwMTRlOWY1OTIiLCJpYXQiOjE3OTE2NTQxNDUsImV4cCI6MTc5MTY1NDIwNX0
signature    = jCb3DwaMmdjsy7mXku50-FLdBiwVagGqQH1yN6t9X-hAMkW7P6cB4B99_2Sh9iBMsoL5kcZYwCT0KtF6TUG4Bw
```

- Осы мәндермен қолтаңбаны тексеру **`true`** қайтаруы тиіс.
- `signature` жолының бірінші таңбасын `A` таңбасына ауыстырыңыз
  (`ACb3DwaMmdjsy7mXku50-...`) — тексеру **`false`** қайтаруы тиіс.

Бұл мысалдың `exp` мерзімі әлдеқашан өтіп кеткен, сондықтан онымен `POST /auth/sessions`
толығымен өтпейді. Ол тек қолтаңбаны тексеру үшін қажет.
