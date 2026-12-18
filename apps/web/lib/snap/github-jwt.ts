import { createPrivateKey, sign } from "node:crypto";

/** GitHub rejects app JWTs that live longer than 10 minutes. */
const JWT_LIFETIME_S = 9 * 60;
/** Backdate `iat` so a server clock running slightly fast still passes. */
const CLOCK_SKEW_S = 60;
const ESCAPED_NEWLINE = /\\n/g;

const base64url = (input: string | Buffer) =>
  Buffer.from(input).toString("base64url");

/**
 * A PEM key from an env var. Dashboards often store it on one line with
 * literal `\n`s; turn those back into newlines.
 */
export function normalizePrivateKey(pem: string): string {
  return pem.replace(ESCAPED_NEWLINE, "\n").trim();
}

/**
 * The RS256 JWT a GitHub App signs to ask for an installation token.
 * https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/generating-a-json-web-token-jwt-for-a-github-app
 */
export function signGithubAppJwt(
  appId: string,
  privateKeyPem: string,
  nowSeconds = Math.floor(Date.now() / 1000)
): string {
  const header = base64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const payload = base64url(
    JSON.stringify({
      iat: nowSeconds - CLOCK_SKEW_S,
      exp: nowSeconds + JWT_LIFETIME_S,
      iss: appId,
    })
  );
  const key = createPrivateKey(normalizePrivateKey(privateKeyPem));
  const signature = sign("sha256", Buffer.from(`${header}.${payload}`), key);
  return `${header}.${payload}.${base64url(signature)}`;
}
