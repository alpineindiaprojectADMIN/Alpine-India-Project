import { DatabaseSync } from "node:sqlite";
import { generateKeyPair, SignJWT } from "jose";
import { schema } from "../../snowpack/data.mjs";

export const origin = "https://snowpack.example.org";
export async function fixture() {
  const db = new DatabaseSync(":memory:");
  db.exec("PRAGMA foreign_keys=ON");
  schema.forEach((sql) => db.exec(sql));
  const env = {
    ACCESS: "pilot",
    PILOT_CODE: "example",
    GOOGLE_CLIENT_ID: "demo.apps.googleusercontent.com",
    DB: {
      prepare(sql) {
        const q = db.prepare(sql);
        return {
          bind: (...args) => ({
            run: () => ({ meta: q.run(...args) }),
            first: () => q.get(...args),
            all: () => ({ results: q.all(...args) }),
          }),
        };
      },
      batch(stmts) {
        db.exec("BEGIN");
        try {
          const out = stmts.map((q) => q.run());
          db.exec("COMMIT");
          return out;
        } catch (e) {
          db.exec("ROLLBACK");
          throw e;
        }
      },
    },
  };
  const { privateKey, publicKey } = await generateKeyPair("RS256");
  const sign = (nonce, subject = "demo", aud = env.GOOGLE_CLIENT_ID) =>
    new SignJWT({ nonce, name: "Private fixture", email: "unused" })
      .setProtectedHeader({ alg: "RS256" })
      .setIssuer("https://accounts.google.com")
      .setSubject(subject)
      .setIssuedAt()
      .setExpirationTime("5m")
      .setAudience(aud)
      .sign(privateKey);
  return { db, env, publicKey, sign };
}
