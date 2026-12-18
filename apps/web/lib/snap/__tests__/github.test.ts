import assert from "node:assert/strict";
import { generateKeyPairSync, verify } from "node:crypto";
import { describe, it } from "node:test";
import { githubRepoKey, parseGithubRepo } from "../github";
import { normalizePrivateKey, signGithubAppJwt } from "../github-jwt";
import { SlidingWindowLimiter } from "../rate-limit";
import { clientIp, isCrossSiteRequest } from "../request-guard";

describe("parseGithubRepo", () => {
  it("accepts owner/repo, repo URLs and clone URLs", () => {
    assert.equal(parseGithubRepo("bklit/bklit-ui"), "bklit/bklit-ui");
    assert.equal(
      parseGithubRepo(" https://github.com/vercel/next.js/tree/canary "),
      "vercel/next.js"
    );
    assert.equal(
      parseGithubRepo("https://github.com/bklit/bklit-ui.git"),
      "bklit/bklit-ui"
    );
  });

  it("rejects dot segments and oversized input", () => {
    assert.equal(parseGithubRepo("../repo"), null);
    assert.equal(parseGithubRepo("owner/.."), null);
    assert.equal(parseGithubRepo(`${"a".repeat(40)}/repo`), null);
    assert.equal(parseGithubRepo(`owner/${"a".repeat(101)}`), null);
    assert.equal(parseGithubRepo(`owner/repo#${"x".repeat(300)}`), null);
  });

  it("keys repos case-insensitively", () => {
    assert.equal(githubRepoKey("Vercel/Next.js"), "vercel/next.js");
  });
});

describe("SlidingWindowLimiter", () => {
  it("allows max hits per window, then reports the wait", () => {
    const limiter = new SlidingWindowLimiter(2, 60_000);
    assert.equal(limiter.hit("ip", 0).success, true);
    assert.equal(limiter.hit("ip", 10_000).success, true);
    assert.deepEqual(limiter.hit("ip", 20_000), {
      success: false,
      retryAfter: 40,
    });
    assert.equal(limiter.hit("other", 20_000).success, true);
    // The first hit slides out of the window.
    assert.equal(limiter.hit("ip", 60_001).success, true);
  });
});

describe("request guard", () => {
  const headers = (init: Record<string, string>) => new Headers(init);

  it("blocks cross-site browser calls, allows same-origin and header-less", () => {
    assert.equal(
      isCrossSiteRequest(headers({ "sec-fetch-site": "cross-site" })),
      true
    );
    assert.equal(
      isCrossSiteRequest(
        headers({
          origin: "https://bklit.com",
          "sec-fetch-site": "same-origin",
        })
      ),
      false
    );
    assert.equal(
      isCrossSiteRequest(
        headers({ origin: "https://evil.example", host: "bklit.com" })
      ),
      true
    );
    assert.equal(isCrossSiteRequest(headers({ origin: "null" })), true);
    assert.equal(isCrossSiteRequest(headers({})), false);
    assert.equal(
      isCrossSiteRequest(
        headers({ origin: "http://localhost:3000", host: "localhost:3015" }),
        true
      ),
      false
    );
  });

  it("reads the client IP from Vercel's headers", () => {
    assert.equal(clientIp(headers({ "x-real-ip": "1.2.3.4" })), "1.2.3.4");
    assert.equal(
      clientIp(headers({ "x-forwarded-for": "5.6.7.8, 10.0.0.1" })),
      "5.6.7.8"
    );
    assert.equal(clientIp(headers({})), "unknown");
  });
});

describe("signGithubAppJwt", () => {
  const { privateKey, publicKey } = generateKeyPairSync("rsa", {
    modulusLength: 2048,
  });
  const pem = privateKey.export({ type: "pkcs1", format: "pem" }).toString();

  it("signs an RS256 JWT GitHub accepts the shape of", () => {
    // One-line env var form with literal \n escapes.
    const escaped = pem.replace(/\n/g, "\\n");
    assert.equal(normalizePrivateKey(escaped), pem.trim());

    const jwt = signGithubAppJwt("12345", escaped, 1_700_000_000);
    const [header, payload, signature] = jwt.split(".") as [
      string,
      string,
      string,
    ];
    const decode = (part: string) =>
      JSON.parse(Buffer.from(part, "base64url").toString());
    assert.deepEqual(decode(header), { alg: "RS256", typ: "JWT" });
    assert.deepEqual(decode(payload), {
      iat: 1_699_999_940,
      exp: 1_700_000_540,
      iss: "12345",
    });
    assert.equal(
      verify(
        "sha256",
        Buffer.from(`${header}.${payload}`),
        publicKey,
        Buffer.from(signature, "base64url")
      ),
      true
    );
  });
});
