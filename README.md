# iSupayX Hackathon - Node.js version

> Important: the official assessment states Elixir is mandatory for Sections B/C/D. This Node.js version is for practice, prototyping, and learning; submit Elixir if the rules are unchanged.

## Requirements
- Node.js 18+ (20 LTS recommended)

## Run
```bash
npm install
npm test
npm start
```
Open http://localhost:8000/docs (Swagger is not included) or use curl/Postman.

### Request
POST /api/v1/transactions
Headers:
- X-Api-Key: test_key_merchant_001
- Idempotency-Key: demo-001
- Content-Type: application/json

```json
{"merchant_id":"test_merchant_001","amount":1000,"currency":"INR","payment_method":"upi","reference_id":"ORDER-001","customer":{"email":"user@example.com","phone":"+919876543210"}}
```

## Architecture
schema -> entity -> business -> compliance -> risk -> mutex-protected transaction -> events

Implemented:
- validation error prefixes from Chapters 29-34
- legacy `verified` and new `approved` KYC compatibility
- payment-method and merchant limits
- 24h duplicate reference check
- idempotency
- transaction state machine
- event envelope + retry/DLQ skeleton
- merchant balance mutex
- seeded assessment credentials

For production, replace the in-memory store with PostgreSQL and the event layer/mutex with Kafka + Redis/Redlock.
