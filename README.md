# bKash Tokenized Checkout Backend

Standalone Fastify + TypeScript + Prisma backend implementing the bKash
Tokenized Checkout flow: Agreement creation, Payment creation/execution,
Agreement cancellation, and Transaction search.

## Setup (local dev, Postgres + Redis via Docker)

```bash
npm install
cp .env.example .env   # fill in DATABASE_URL, REDIS_URL, and bKash sandbox credentials
docker compose -f docker-compose.dev.yml up -d   # starts Postgres + Redis only
npm run prisma:migrate
npm run dev
```

## Full stack via Docker (app + Postgres + Redis)

```bash
cp .env.example .env   # fill in bKash sandbox credentials; DB/Redis URLs are overridden by compose
docker compose up -d --build
docker compose exec app npm run prisma:deploy
```

## Testing with Postman / Swagger

- **Swagger UI:** once the server is running, open `http://localhost:4000/docs`
  in a browser for interactive API docs (request/response schemas, try-it-out).
- **Postman:** import `postman/bkash-tokenized-checkout.postman_collection.json`
  into Postman. It includes every route with a `baseUrl` variable
  (default `http://localhost:4000`). Suggested test order:
  1. Run **Create Agreement** — copy the printed `bkashURL` from the Postman
     console into a browser and complete wallet/OTP/PIN as a real customer would.
  2. After bKash redirects to your callback, check your `bkash_agreements`
     table (or server logs) for the new `agreementID`, then set it as the
     `agreementID` collection variable.
  3. Run **Create Payment** — same idea, open the returned `bkashURL` in a
     browser to enter the PIN.
  4. Once the payment callback fires, use **Search Transaction** with the
     resulting `trxID` to verify.
- `GET /` returns a quick JSON map of every available endpoint.

## Endpoints

All routes are prefixed with `/api/bkash`.

| Method | Path | Purpose |
|---|---|---|
| POST | `/agreement` | Body `{ payerReference }`. Returns `bkashURL` to redirect the customer to. |
| GET | `/callback/agreement` | bKash redirects here after wallet/OTP/PIN verification. Executes the agreement and redirects to your frontend. |
| POST | `/agreement/cancel` | Body `{ agreementID }`. Cancels a stored agreement. |
| POST | `/payment` | Body `{ agreementID, amount, merchantInvoiceNumber }`. Requires a COMPLETED agreement. Returns `bkashURL`. |
| GET | `/callback/payment` | bKash redirects here after PIN verification. Executes the payment and redirects to your frontend. |
| GET | `/transaction/:trxID` | Looks up a completed transaction by trxID. |

## Flow

1. Frontend calls `POST /agreement` with the customer's `payerReference`.
2. Redirect the customer to the returned `bkashURL`.
3. bKash redirects back to `GET /callback/agreement?paymentID=...&status=...`.
   On success, the backend calls Execute Agreement, stores `agreementID`,
   and redirects to `FRONTEND_AGREEMENT_SUCCESS_URL`.
4. To take a payment, call `POST /payment` with the stored `agreementID`.
5. Redirect the customer to the returned `bkashURL` (PIN only, no OTP).
6. bKash redirects to `GET /callback/payment`, which executes the payment,
   stores `trxID`, and redirects to `FRONTEND_PAYMENT_SUCCESS_URL`.

## Notes

- The bKash `id_token` is cached in Redis (`bkash:token`, TTL matches
  `expires_in`) and proactively refreshed every 50 minutes
  (`BkashTokenService`). A short-lived Redis lock (`bkash:token:lock`)
  ensures that when multiple app instances race to refresh at the same
  time, only one calls bKash and the rest read the fresh token back from
  Redis. This makes the token cache safe to run behind multiple Docker
  replicas / PM2 cluster workers.
- Endpoint paths beyond `token/grant` and `token/refresh` follow bKash's
  standard Tokenized Checkout v1.2.0-beta convention
  (`src/config/bkash-endpoints.ts`). Confirm the exact paths against the
  sandbox docs bKash shared during your onboarding before going live —
  some merchants get slightly different paths.
- All raw bKash responses are stored in `rawCreateResponse` /
  `rawExecuteResponse` JSON columns for auditing and debugging.
