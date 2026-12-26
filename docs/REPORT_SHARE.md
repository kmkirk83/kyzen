# Tokenized public report share links

Free-audit prospects open `/report/share/<token>` without login. The token
maps to exactly one organization; only that tenant's engine actuals are
served. Live vs sample is labeled from the actual live-run count;
unconfigured engines show `not_configured`, never simulated figures.

- Create (authenticated, non-VIEWER): `POST /api/report/share`
  `{ "brand": "Client Name", "expiresInDays": 30 }` → `{ shareUrl, record }`
  (expiry clamped 1–90 days; URL shown once). Also the button on `/report`.
- List own links: `GET /api/report/share`
- Revoke: `DELETE /api/report/share?id=<record-id>` (tenant-scoped)
- Public read: `GET /api/report/share/<token>` — invalid/expired/revoked
  all return the same 404; `no-store` + `noindex` headers.

Storage reuses the `ApiKey` table with scope `report:share` (hashed token,
`expiresAt`, `revokedAt`) — no schema migration. Hashes are
domain-separated and tokens use the `kyzshr_` prefix, so a share token
cannot be replayed as an API key.
