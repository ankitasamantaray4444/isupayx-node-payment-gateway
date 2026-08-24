# Decision Log - Node.js Practice Implementation

## Validation Layer Analysis
Order follows the specification: Schema -> Entity -> Business Rule -> Compliance -> Risk.

- Schema (`SCHEMA_*`): request structure/types; fastest and requires no DB.
- Entity (`ENTITY_*`): merchant/payment method existence and status.
- Business Rule (`RULE_*`): cross-entity limits, duplicate references, currency rules.
- Compliance (`COMPLIANCE_*`): sanctions/geography/time/reporting checks.
- Risk (`RISK_*`): fraud scoring; most expensive, so it runs last.

## Contradiction found
KYC has legacy `verified` and current `approved`. Both are accepted as valid.

## Concurrency decision
The specification requires the mutex to be acquired before the DB transaction and released after commit. The practice implementation wraps the transaction creation in `withMutex()` and uses the key `mutex:merchant_balance:{merchant_id}`.

## Event decision
The spec distinguishes ephemeral internal Pub/Sub from durable Kafka. This Node practice version implements the event envelope, retry skeleton and DLQ in memory. A production implementation should use Kafka for durable delivery.

## AI usage
This Node version is an alternative implementation for practice. The assessment says Elixir is mandatory for Sections B/C/D, so this should not replace an Elixir submission when that rule applies.
