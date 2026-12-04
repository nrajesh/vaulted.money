/*
 * A passkey for quick hide on the website.
 *
 * The browser makes a key pair on this device, kept behind the fingerprint,
 * face or PIN. Unlocking asks the browser to sign a fresh random challenge
 * with it; the page then checks the signature itself with the browser's
 * built-in crypto. Nothing is sent to a server, and it works offline.
 *
 * This is a privacy screen, not encryption: anyone with developer tools open
 * on the page can step round it. It stops someone sitting at an unlocked
 * browser. No package is needed.
 */

/** What the browser hands back when the passkey is made. */
export interface PasskeyCredential {
  /** The credential id, base64url. */
  id: string;
  /** The public key as SubjectPublicKeyInfo, base64url. */
  publicKey: string;
  /** COSE algorithm: -7 is ES256, -257 is RS256. */
  alg: -7 | -257;
}

/**
 * The recovery code is the way back in when the passkey is gone. Only a salted
 * hash is kept, so the code cannot be read back from this device.
 */
export interface RecoveryHash {
  salt: string;
  hash: string;
}

export interface PasskeyRecord extends PasskeyCredential {
  recovery: RecoveryHash;
}

const PASSKEY_KEY = "vm.quickHide.passkey";

export const toBase64Url = (bytes: Uint8Array): string => {
  let binary = "";
  bytes.forEach((byte) => (binary += String.fromCharCode(byte)));
  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
};

export const fromBase64Url = (text: string): Uint8Array => {
  const padded = text.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(padded + "=".repeat((4 - (padded.length % 4)) % 4));
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
};

export const loadPasskey = (
  storage: Pick<Storage, "getItem">,
): PasskeyRecord | null => {
  try {
    const parsed = JSON.parse(storage.getItem(PASSKEY_KEY) ?? "null");
    if (
      parsed &&
      typeof parsed.id === "string" &&
      typeof parsed.publicKey === "string" &&
      (parsed.alg === -7 || parsed.alg === -257) &&
      typeof parsed.recovery?.salt === "string" &&
      typeof parsed.recovery?.hash === "string"
    ) {
      return parsed as PasskeyRecord;
    }
  } catch {
    // Unreadable, or made without a recovery code: treat as no passkey.
  }
  return null;
};

export const savePasskey = (
  storage: Pick<Storage, "setItem" | "removeItem">,
  record: PasskeyRecord | null,
) => {
  try {
    if (record) storage.setItem(PASSKEY_KEY, JSON.stringify(record));
    else storage.removeItem(PASSKEY_KEY);
  } catch {
    // Storage blocked: the passkey cannot be remembered.
  }
};

/**
 * An ECDSA signature from an authenticator is DER (SEQUENCE of two INTEGERs,
 * each possibly with a leading zero or fewer than 32 bytes); WebCrypto wants
 * the two numbers as one 64-byte block.
 */
export const derToRawEcdsa = (der: Uint8Array): Uint8Array => {
  const fail = () => new Error("Not a valid ECDSA signature");
  let offset = 0;
  const readLength = () => {
    const first = der[offset++];
    if (first === undefined) throw fail();
    if (first < 0x80) return first;
    const bytes = first & 0x7f;
    if (bytes < 1 || bytes > 2) throw fail();
    let length = 0;
    for (let i = 0; i < bytes; i++) {
      const next = der[offset++];
      if (next === undefined) throw fail();
      length = (length << 8) | next;
    }
    return length;
  };
  if (der[offset++] !== 0x30) throw fail();
  if (readLength() !== der.length - offset) throw fail();

  const readInteger = (): Uint8Array => {
    if (der[offset++] !== 0x02) throw fail();
    const length = readLength();
    if (length < 1 || offset + length > der.length) throw fail();
    let value = der.slice(offset, offset + length);
    offset += length;
    while (value.length > 1 && value[0] === 0) value = value.slice(1);
    if (value.length > 32) throw fail();
    const padded = new Uint8Array(32);
    padded.set(value, 32 - value.length);
    return padded;
  };

  const r = readInteger();
  const s = readInteger();
  if (offset !== der.length) throw fail();
  const raw = new Uint8Array(64);
  raw.set(r, 0);
  raw.set(s, 32);
  return raw;
};

const sha256 = async (data: Uint8Array): Promise<Uint8Array> =>
  new Uint8Array(await crypto.subtle.digest("SHA-256", data as BufferSource));

const equal = (a: Uint8Array, b: Uint8Array) =>
  a.length === b.length && a.every((byte, index) => byte === b[index]);

export interface AssertionParts {
  authenticatorData: Uint8Array;
  clientDataJSON: Uint8Array;
  signature: Uint8Array;
}

/**
 * Checks a passkey signature the way a server would: the challenge, the
 * kind of request and the page's origin in the client data; the page's
 * domain and the "user verified" flag in the authenticator data; and the
 * signature itself. All of them must hold.
 */
export const verifyAssertion = async (
  record: PasskeyCredential,
  parts: AssertionParts,
  expected: { challenge: Uint8Array; origin: string; rpId: string },
): Promise<boolean> => {
  try {
    const client = JSON.parse(new TextDecoder().decode(parts.clientDataJSON));
    if (client.type !== "webauthn.get") return false;
    if (client.origin !== expected.origin) return false;
    if (client.challenge !== toBase64Url(expected.challenge)) return false;

    const { authenticatorData } = parts;
    if (authenticatorData.length < 37) return false;
    const rpIdHash = await sha256(new TextEncoder().encode(expected.rpId));
    if (!equal(authenticatorData.slice(0, 32), rpIdHash)) return false;
    const flags = authenticatorData[32];
    const userPresent = (flags & 0x01) !== 0;
    const userVerified = (flags & 0x04) !== 0;
    if (!userPresent || !userVerified) return false;

    const signed = new Uint8Array(authenticatorData.length + 32);
    signed.set(authenticatorData, 0);
    signed.set(await sha256(parts.clientDataJSON), authenticatorData.length);

    const spki = fromBase64Url(record.publicKey) as BufferSource;
    if (record.alg === -7) {
      const key = await crypto.subtle.importKey(
        "spki",
        spki,
        { name: "ECDSA", namedCurve: "P-256" },
        false,
        ["verify"],
      );
      return await crypto.subtle.verify(
        { name: "ECDSA", hash: "SHA-256" },
        key,
        derToRawEcdsa(parts.signature) as BufferSource,
        signed as BufferSource,
      );
    }
    const key = await crypto.subtle.importKey(
      "spki",
      spki,
      { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
      false,
      ["verify"],
    );
    return await crypto.subtle.verify(
      "RSASSA-PKCS1-v1_5",
      key,
      parts.signature as BufferSource,
      signed as BufferSource,
    );
  } catch {
    return false;
  }
};

/*
 * Recovery code: 20 letters and digits (100 bits), written in groups of four.
 * The alphabet has 32 symbols and leaves out 0, 1, I and O, which are easy to
 * misread when copying the code by hand.
 */
const RECOVERY_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const RECOVERY_LENGTH = 20;
const RECOVERY_ITERATIONS = 150_000;

export const makeRecoveryCode = (): string => {
  const letters = Array.from(
    crypto.getRandomValues(new Uint8Array(RECOVERY_LENGTH)),
    // 256 is a multiple of 32, so masking adds no bias.
    (byte) => RECOVERY_ALPHABET[byte & 31],
  );
  return letters.join("").replace(/(.{4})(?=.)/g, "$1-");
};

/** Upper case, and anything that is not a letter or digit ignored. */
export const normaliseRecoveryCode = (typed: string): string =>
  typed.toUpperCase().replace(/[^A-Z0-9]/g, "");

const deriveRecoveryHash = async (
  code: string,
  salt: Uint8Array,
): Promise<Uint8Array> => {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(normaliseRecoveryCode(code)),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  return new Uint8Array(
    await crypto.subtle.deriveBits(
      {
        name: "PBKDF2",
        hash: "SHA-256",
        salt: salt as BufferSource,
        iterations: RECOVERY_ITERATIONS,
      },
      key,
      256,
    ),
  );
};

export const hashRecoveryCode = async (code: string): Promise<RecoveryHash> => {
  const salt = randomBytes(16);
  return {
    salt: toBase64Url(salt),
    hash: toBase64Url(await deriveRecoveryHash(code, salt)),
  };
};

export const checkRecoveryCode = async (
  recovery: RecoveryHash,
  typed: string,
): Promise<boolean> => {
  try {
    if (normaliseRecoveryCode(typed).length !== RECOVERY_LENGTH) return false;
    const derived = await deriveRecoveryHash(
      typed,
      fromBase64Url(recovery.salt),
    );
    return equal(derived, fromBase64Url(recovery.hash));
  } catch {
    return false;
  }
};

/** What the browser has to provide for a passkey to work here. */
export const passkeysSupported = async (): Promise<boolean> => {
  try {
    if (
      typeof window === "undefined" ||
      !window.isSecureContext ||
      !("PublicKeyCredential" in window) ||
      !navigator.credentials ||
      !crypto?.subtle
    ) {
      return false;
    }
    return await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
  } catch {
    return false;
  }
};

const randomBytes = (length: number) =>
  crypto.getRandomValues(new Uint8Array(length));

/**
 * Makes the passkey (this asks for the fingerprint, face or PIN). Returns
 * null when the person cancels, or when the browser cannot hand over the
 * public key (older browsers), since without it nothing could be checked.
 */
export const createPasskey = async (
  displayName: string,
): Promise<PasskeyCredential | null> => {
  try {
    const credential = (await navigator.credentials.create({
      publicKey: {
        rp: { name: "Vaulted Money" },
        user: {
          id: randomBytes(16) as BufferSource,
          name: displayName,
          displayName,
        },
        challenge: randomBytes(32) as BufferSource,
        // ES256 first; RS256 for authenticators that only do RSA.
        pubKeyCredParams: [
          { type: "public-key", alg: -7 },
          { type: "public-key", alg: -257 },
        ],
        authenticatorSelection: {
          authenticatorAttachment: "platform",
          userVerification: "required",
          residentKey: "discouraged",
        },
        timeout: 60_000,
      },
    })) as PublicKeyCredential | null;
    if (!credential) return null;
    const response = credential.response as AuthenticatorAttestationResponse;
    const publicKey = response.getPublicKey?.();
    const alg = response.getPublicKeyAlgorithm?.();
    if (!publicKey || (alg !== -7 && alg !== -257)) return null;
    return {
      id: toBase64Url(new Uint8Array(credential.rawId)),
      publicKey: toBase64Url(new Uint8Array(publicKey)),
      alg,
    };
  } catch {
    return null;
  }
};

/** Asks for the fingerprint, face or PIN and checks the signature. */
export const checkPasskey = async (
  record: PasskeyCredential,
  page: { origin: string; rpId: string } = {
    origin: window.location.origin,
    rpId: window.location.hostname,
  },
): Promise<boolean> => {
  try {
    const challenge = randomBytes(32);
    const assertion = (await navigator.credentials.get({
      publicKey: {
        challenge: challenge as BufferSource,
        allowCredentials: [
          {
            type: "public-key",
            id: fromBase64Url(record.id) as BufferSource,
          },
        ],
        userVerification: "required",
        timeout: 60_000,
      },
    })) as PublicKeyCredential | null;
    if (!assertion) return false;
    const response = assertion.response as AuthenticatorAssertionResponse;
    return await verifyAssertion(
      record,
      {
        authenticatorData: new Uint8Array(response.authenticatorData),
        clientDataJSON: new Uint8Array(response.clientDataJSON),
        signature: new Uint8Array(response.signature),
      },
      { challenge, ...page },
    );
  } catch {
    // Cancelled, timed out, or the passkey no longer exists: the browser
    // reports all three the same way.
    return false;
  }
};
