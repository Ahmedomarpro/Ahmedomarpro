# Contact JSON API

The existing deployed endpoint now accepts JSON and returns JSON:

`https://script.google.com/macros/s/AKfycbx61jK5T90AaKX7mKklqdJ3-q2vvhcc_9bXERAPJT8Ig4CM71UeWFrcAqhu-Q7mjvmV-A/exec`

## Request

Send `POST` with `Content-Type: application/json`. Follow redirects (for example, `curl -L`).

```json
{
  "requestId": "a-generated-uuid-for-this-request",
  "name": "Jane Smith",
  "type": "Project inquiry",
  "jobTitle": "Product Manager",
  "purpose": "Discussion",
  "message": "I would like to discuss a mobile application.",
  "language": "en"
}
```

| Field | Contract |
| --- | --- |
| requestId | Required, 16–80 letters, numbers or hyphens; generate a UUID for a new request and reuse it for retries. |
| name | Required text, at most 100 characters. |
| jobTitle | Required text, at most 120 characters. |
| type | `Project inquiry`, `Job opportunity`, `Collaboration`, `Technical consultation`, or `Other`. |
| purpose | `Meeting` or `Discussion`. |
| message | Optional text, at most 2,000 characters. |
| language | Optional `en` or `ar`; defaults to `en`. |
| origin | Optional source label, at most 300 characters; defaults to `API`. This is metadata, not authentication. |

The endpoint is public and appends contact requests only. It does not provide spreadsheet read access. It does not send email notifications.

## Success

```json
{
  "type": "portfolio-contact-result",
  "requestId": "a-generated-uuid-for-this-request",
  "ok": true,
  "duplicate": false,
  "message": "Request saved successfully."
}
```

Repeating the same `requestId` returns `ok: true, duplicate: true` without adding another row. A duplicate ID does not update its existing row.

## Errors

```json
{
  "type": "portfolio-contact-result",
  "requestId": null,
  "ok": false,
  "code": "INVALID_JSON",
  "error": "Request body must be valid JSON."
}
```

Codes: `INVALID_JSON`, `INVALID_REQUEST`, `INVALID_ORIGIN` (iframe mode), `SAVE_FAILED`. Apps Script responses use HTTP 200 for application errors too; always inspect `ok`. Google/platform failures may return non-JSON responses, so also handle network and JSON parsing errors. Keep the same ID on an uncertain retry.

## Compatibility

JSON mode is intended for mobile apps, backend services, Postman, and command-line clients. Cross-origin browser `application/json` requests can require a CORS preflight; the existing website therefore keeps its iframe/postMessage submission flow. Do not use `no-cors` and claim success from an unreadable response.

Form-encoded POST bodies are also supported. The website explicitly sends `transport=iframe` and an approved `origin`. Legacy form-encoded requests with an approved portfolio origin retain iframe acknowledgements; JSON requests without `transport` return JSON regardless of `origin`.

## Verified live behavior

A labeled test submission returned `ok: true, duplicate: false`, repeating it returned `duplicate: true`, and an incomplete request returned `INVALID_REQUEST`. Only the first valid request adds a row.
