import { webcrypto } from "node:crypto";
import { beforeAll, describe, expect, it, vi } from "vitest";
import {
  checkRecoveryCode,
  derToRawEcdsa,
  fromBase64Url,
  hashRecoveryCode,
  loadPasskey,
  makeRecoveryCode,
  normaliseRecoveryCode,
  savePasskey,
  toBase64Url,
  verifyAssertion,
  type PasskeyCredential,
  type PasskeyRecord,
} from "@/lib/quickHidePasskey";

/*
 * These tests act as the authenticator: they make real keys and sign with
 * WebCrypto, then hand the result to the code under test. Nothing is mocked,
 * so a wrong byte order or a skipped check shows up as a failure.
 */

// jsdom has no SubtleCrypto; Node's is the real thing.
beforeAll(() => {
  vi.stubGlobal("crypto", webcrypto);
});

const ORIGIN = "https://vaulted.money";
const RP_ID = "vaulted.money";
const encoder = new TextEncoder();

const sha256 = async (data: Uint8Array) =>
  new Uint8Array(await crypto.subtle.digest("SHA-256", data as BufferSource));

/** Raw r||s (WebCrypto) to the DER an authenticator sends. */
const rawToDer = (raw: Uint8Array): Uint8Array => {
  const integer = (bytes: Uint8Array) => {
    let value = bytes;
    while (value.length > 1 && value[0] === 0) value = value.slice(1);
    if (value[0] & 0x80) value = Uint8Array.from([0, ...value]);
    return Uint8Array.from([0x02, value.length, ...value]);
  };
  const r = integer(raw.slice(0, 32));
  const s = integer(raw.slice(32));
  return Uint8Array.from([0x30, r.length + s.length, ...r, ...s]);
};

const makeAuthenticator = async (alg: -7 | -257) => {
  const keys =
    alg === -7
      ? await crypto.subtle.generateKey(
          { name: "ECDSA", namedCurve: "P-256" },
          true,
          ["sign", "verify"],
        )
      : await crypto.subtle.generateKey(
          {
            name: "RSASSA-PKCS1-v1_5",
            modulusLength: 2048,
            publicExponent: new Uint8Array([1, 0, 1]),
            hash: "SHA-256",
          },
          true,
          ["sign", "verify"],
        );
  const spki = new Uint8Array(
    await crypto.subtle.exportKey("spki", keys.publicKey),
  );
  const record: PasskeyCredential = {
    id: toBase64Url(encoder.encode("credential")),
    publicKey: toBase64Url(spki),
    alg,
  };

  const assert = async (
    challenge: Uint8Array,
    overrides: {
      origin?: string;
      type?: string;
      rpId?: string;
      flags?: number;
      challengeText?: string;
    } = {},
  ) => {
    const clientDataJSON = encoder.encode(
      JSON.stringify({
        type: overrides.type ?? "webauthn.get",
        challenge: overrides.challengeText ?? toBase64Url(challenge),
        origin: overrides.origin ?? ORIGIN,
      }),
    );
    const authenticatorData = new Uint8Array(37);
    authenticatorData.set(
      await sha256(encoder.encode(overrides.rpId ?? RP_ID)),
    );
    authenticatorData[32] = overrides.flags ?? 0x05; // user present + verified
    const signed = new Uint8Array(37 + 32);
    signed.set(authenticatorData);
    signed.set(await sha256(clientDataJSON), 37);
    const signature = new Uint8Array(
      await crypto.subtle.sign(
        alg === -7 ? { name: "ECDSA", hash: "SHA-256" } : "RSASSA-PKCS1-v1_5",
        keys.privateKey,
        signed as BufferSource,
      ),
    );
    return {
      authenticatorData,
      clientDataJSON,
      signature: alg === -7 ? rawToDer(signature) : signature,
    };
  };
  return { record, assert };
};

const challenge = () => crypto.getRandomValues(new Uint8Array(32));
const expectedFor = (c: Uint8Array) => ({
  challenge: c,
  origin: ORIGIN,
  rpId: RP_ID,
});

describe("passkey verification (real signatures)", () => {
  for (const alg of [-7, -257] as const) {
    const name = alg === -7 ? "ES256" : "RS256";

    describe(name, () => {
      it("accepts a good assertion", async () => {
        const { record, assert } = await makeAuthenticator(alg);
        const c = challenge();
        expect(
          await verifyAssertion(record, await assert(c), expectedFor(c)),
        ).toBe(true);
      });

      it("refuses a signature made with another key", async () => {
        const mine = await makeAuthenticator(alg);
        const other = await makeAuthenticator(alg);
        const c = challenge();
        expect(
          await verifyAssertion(
            mine.record,
            await other.assert(c),
            expectedFor(c),
          ),
        ).toBe(false);
      });

      it("refuses a tampered signature", async () => {
        const { record, assert } = await makeAuthenticator(alg);
        const c = challenge();
        const parts = await assert(c);
        parts.signature[parts.signature.length - 1] ^= 1;
        expect(await verifyAssertion(record, parts, expectedFor(c))).toBe(
          false,
        );
      });

      it("refuses an answer to a different challenge (a replay)", async () => {
        const { record, assert } = await makeAuthenticator(alg);
        const old = challenge();
        expect(
          await verifyAssertion(
            record,
            await assert(old),
            expectedFor(challenge()),
          ),
        ).toBe(false);
      });

      it("refuses another page's origin, a registration, and another domain", async () => {
        const { record, assert } = await makeAuthenticator(alg);
        const c = challenge();
        for (const override of [
          { origin: "https://evil.example" },
          { type: "webauthn.create" },
          { rpId: "evil.example" },
        ]) {
          expect(
            await verifyAssertion(
              record,
              await assert(c, override),
              expectedFor(c),
            ),
          ).toBe(false);
        }
      });

      it("refuses an assertion where the person was not verified", async () => {
        const { record, assert } = await makeAuthenticator(alg);
        const c = challenge();
        // 0x01 = present only; 0x04 = verified only.
        for (const flags of [0x01, 0x04, 0x00]) {
          expect(
            await verifyAssertion(
              record,
              await assert(c, { flags }),
              expectedFor(c),
            ),
          ).toBe(false);
        }
      });
    });
  }

  it("refuses short or garbled input without throwing", async () => {
    const { record } = await makeAuthenticator(-7);
    const c = challenge();
    expect(
      await verifyAssertion(
        record,
        {
          authenticatorData: new Uint8Array(5),
          clientDataJSON: encoder.encode("not json"),
          signature: new Uint8Array(3),
        },
        expectedFor(c),
      ),
    ).toBe(false);
  });
});

describe("DER to raw ECDSA", () => {
  it("round-trips real signatures, including short and zero-padded numbers", async () => {
    const { record, assert } = await makeAuthenticator(-7);
    void record;
    for (let i = 0; i < 60; i++) {
      const c = challenge();
      const parts = await assert(c);
      const raw = derToRawEcdsa(parts.signature);
      expect(raw).toHaveLength(64);
      expect(rawToDer(raw)).toEqual(parts.signature);
    }
  });

  it("left-pads a number shorter than 32 bytes", () => {
    // r = 0x01, s = 0x02
    const raw = derToRawEcdsa(Uint8Array.from([0x30, 6, 2, 1, 1, 2, 1, 2]));
    expect(raw[31]).toBe(1);
    expect(raw[63]).toBe(2);
    expect(raw.slice(0, 31).every((b) => b === 0)).toBe(true);
  });

  it("drops the zero that keeps a high-bit number positive", () => {
    const high = new Uint8Array(32).fill(0xff);
    const der = Uint8Array.from([
      0x30,
      2 + 33 + 2 + 1,
      2,
      33,
      0,
      ...high,
      2,
      1,
      5,
    ]);
    const raw = derToRawEcdsa(der);
    expect(raw.slice(0, 32)).toEqual(high);
    expect(raw[63]).toBe(5);
  });

  it("refuses things that are not a signature", () => {
    for (const bad of [
      new Uint8Array(0),
      Uint8Array.from([0x31, 0]),
      Uint8Array.from([0x30, 5, 2, 1, 1]),
      Uint8Array.from([0x30, 6, 2, 1, 1, 2, 1, 2, 9]),
      Uint8Array.from([0x30, 70, 2, 34, ...new Array(34).fill(1)]),
    ]) {
      expect(() => derToRawEcdsa(bad)).toThrow();
    }
  });
});

describe("passkey record storage", () => {
  const memory = () => {
    const data = new Map<string, string>();
    return {
      getItem: (key: string) => data.get(key) ?? null,
      setItem: (key: string, value: string) => void data.set(key, value),
      removeItem: (key: string) => void data.delete(key),
    };
  };

  it("keeps and forgets a record", () => {
    const storage = memory();
    const record: PasskeyRecord = {
      id: "a",
      publicKey: "b",
      alg: -7,
      recovery: { salt: "s", hash: "h" },
    };
    savePasskey(storage, record);
    expect(loadPasskey(storage)).toEqual(record);
    savePasskey(storage, null);
    expect(loadPasskey(storage)).toBeNull();
  });

  it("treats a damaged record as no passkey", () => {
    const storage = memory();
    storage.setItem("vm.quickHide.passkey", "{oops");
    expect(loadPasskey(storage)).toBeNull();
    storage.setItem(
      "vm.quickHide.passkey",
      JSON.stringify({ id: "a", publicKey: "b", alg: 5 }),
    );
    expect(loadPasskey(storage)).toBeNull();
  });

  it("ignores a record without a recovery code, so nobody is locked out by it", () => {
    const storage = memory();
    storage.setItem(
      "vm.quickHide.passkey",
      JSON.stringify({ id: "a", publicKey: "b", alg: -7 }),
    );
    expect(loadPasskey(storage)).toBeNull();
  });

  it("converts base64url both ways", () => {
    const bytes = Uint8Array.from([251, 255, 254, 0, 1]);
    expect(toBase64Url(bytes)).not.toMatch(/[+/=]/);
    expect(fromBase64Url(toBase64Url(bytes))).toEqual(bytes);
  });
});

describe("recovery code", () => {
  it("is 20 letters and digits in five groups, with no look-alike characters", () => {
    for (let i = 0; i < 50; i++) {
      expect(makeRecoveryCode()).toMatch(
        /^([A-HJ-NP-Z2-9]{4}-){4}[A-HJ-NP-Z2-9]{4}$/,
      );
    }
  });

  it("is different every time", () => {
    const codes = new Set(Array.from({ length: 20 }, makeRecoveryCode));
    expect(codes.size).toBe(20);
  });

  it("reads the code however it is typed", () => {
    expect(normaliseRecoveryCode(" abcd efgh-jklm_npqr stuv\n")).toBe(
      "ABCDEFGHJKLMNPQRSTUV",
    );
  });

  it("accepts the right code, in any case or spacing, and nothing else", async () => {
    const code = makeRecoveryCode();
    const recovery = await hashRecoveryCode(code);
    expect(await checkRecoveryCode(recovery, code)).toBe(true);
    expect(await checkRecoveryCode(recovery, code.toLowerCase())).toBe(true);
    expect(await checkRecoveryCode(recovery, code.replace(/-/g, " "))).toBe(
      true,
    );

    const other = makeRecoveryCode();
    expect(await checkRecoveryCode(recovery, other)).toBe(false);
    expect(await checkRecoveryCode(recovery, "")).toBe(false);
    expect(await checkRecoveryCode(recovery, code.slice(0, -1))).toBe(false);
    // One character off.
    const off = code.slice(0, -1) + (code.endsWith("A") ? "B" : "A");
    expect(await checkRecoveryCode(recovery, off)).toBe(false);
  });

  it("keeps only a salted hash, never the code", async () => {
    const code = makeRecoveryCode();
    const first = await hashRecoveryCode(code);
    const second = await hashRecoveryCode(code);
    expect(JSON.stringify(first)).not.toContain(normaliseRecoveryCode(code));
    // A fresh salt each time: the same code does not give the same hash.
    expect(first.hash).not.toBe(second.hash);
  });

  it("treats a damaged hash as a wrong code", async () => {
    expect(
      await checkRecoveryCode({ salt: "!!", hash: "!!" }, makeRecoveryCode()),
    ).toBe(false);
  });
});
