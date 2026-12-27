# Email verification needs proof of the account (2026-12-27)

The emailed link proves who reads the inbox, not who opened the account.

- In a browser signed in to that account: the link verifies on its own, as before.
- Anywhere else: `POST /auth/verify-email` answers 403 until the account's password comes with it.
- The token is looked up first and used up last, so a wrong password does not cost the link.
- An address owner who did not sign up uses the password reset, which already replaces the password and ends every session.

No migration. Covered by `verify-email.spec.ts` and `auth-tokens.service.spec.ts`.
