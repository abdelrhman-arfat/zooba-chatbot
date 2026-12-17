

# API Calling Rules (Frontend)

## Required Headers

Every request MUST send:

| Header | Value | Why |
|--------|-------|-----|
| `Accept` | `application/json` | The API only returns JSON |
| `Accept-Language` | `ar` or `en` | Localization — every `msg` is translated by the server. This is REQUIRED; without it messages come back in the default language |
| `Authorization` | `Bearer {token}` | Only for AUTH/OPTIONAL endpoints (not PUBLIC) |

Never hardcode the language — read it from the app's current locale and send it on every single request.

## Response Envelope Pattern

Every response — success or failure — uses the SAME envelope:

```json
{
  "key": "success",
  "msg": "human readable message",
  "code": 200,
  "response_status": {
    "error": false,
    "validation_errors": {}
  },
  "data": { ... } | null
}
```

| Field | Type | Meaning |
|-------|------|---------|
| `key` | string | **Source of truth.** `success` = OK, anything else = failure |
| `msg` | string | Human-readable message, already translated. Show it to the user as-is |
| `code` | int | Logical code (not HTTP truth) |
| `response_status.error` | bool | `true` when the request failed |
| `response_status.validation_errors` | object | Field → array of error messages (validation only) |
| `data` | object/null | Payload. `null` when empty/failed |

## Failure Detection — `key` field

**Never branch on the HTTP status code.** The backend returns the envelope in every case; the ONLY reliable signal is `key`.

| `key` | Meaning | Frontend action |
|-------|---------|-----------------|
| `success` | OK | Read `data` |
| `fail` | Business/validation error | Show `msg`; map `response_status.validation_errors` onto form fields |
| `unauthenticated` | Token missing/invalid | Clear token, redirect to login |
| `unauthorized` | No permission | Show `msg`, block the action |
| `needActive` | Account not activated | Take user to activation/OTP flow |
| `blocked` | User is blocked | Force logout, show block message |
| `exception` | Server error | Show `msg` as a generic error |

Rules:

- ALWAYS inspect `key` first — never read `data` when `key !== "success"`.
- `data` is `null` on failure. Do not assume `data` exists.
- Show `msg` directly in toasts/alerts — do not invent your own messages.
- On validation failure, merge `response_status.validation_errors` into the form: `field_name → messages[]`.

## Pagination Pattern

### Request

```
GET {url}?page=1&per_page=20
```

- `page` optional, default `1`
- `per_page` optional, default `20`, max `100`

### Response

Paginated lists ALWAYS nest items and metadata under `data` in this exact shape:

```json
{
  "data": {
    "items": [ ... ],
    "pagination": {
      "total_items": 50,
      "count_items": 20,
      "per_page": 20,
      "total_pages": 3,
      "current_page": 1,
      "next_page_url": "https://example.com/api/endpoint?page=2",
      "perv_page_url": null
    }
  }
}
```

| Field | Type | Notes |
|-------|------|-------|
| `total_items` | int | Total records matching the query |
| `count_items` | int | Items actually on this page |
| `per_page` | int | Requested page size |
| `total_pages` | int | Total number of pages |
| `current_page` | int | Current page |
| `next_page_url` | string/null | `null` = this is the last page, stop fetching |
| `perv_page_url` | string/null | `null` = this is the first page |

Rules:

- Items always live in `data.items`; metadata in `data.pagination`.
- Infinite scroll: fetch next page while `next_page_url` is not `null`.
- Page indicator: render `total_pages` dots/numbers.
- `count_items` may be less than `per_page` on the last page — do not hardcode a "20 items" assumption.
- Note the backend typo `perv_page_url` (not `prev_page_url`) — keep using the exact key.

## Universal Conventions

- Dates are `Y-m-d H:i:s`.
- Empty payloads return `data: null`, never an empty structure mismatch — guard for `null`.
- Never assume HTTP status (200/400/422...) tells you success — check `key`.
- File uploads have per-endpoint size/type limits — enforce client-side too.
