import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { reviewedFont, checkCommitMessage, checkName, checkText, isNoReply, checkIdentity } from "./privacy.mjs";

const font = "app/Inter_400Regular.ttf";
const bytes = readFileSync(font);
assert(reviewedFont(font, bytes));
assert(!reviewedFont("app/unknown.ttf", bytes));
assert(!reviewedFont(font, bytes.subarray(1)));

for (const path of ["config/.env.local", ".aws/credentials", "keys/id_ed25519", "cert.p12", "dump.sql"]) {
  assert.equal(checkName(path), "private filename");
}
for (const [value, reason] of [
  [["personal", "example.invalid"].join("@"), "unapproved email"],
  ["1".repeat(12), "AWS account number"],
  ["+" + "4".repeat(11), "possible international phone number"],
  ["https://" + "user:pass" + "@host", "credential in URL"],
  ["ghp_" + "x".repeat(36), "GitHub credential"],
  [["-----BEGIN", "PRIVATE KEY-----"].join(" "), "private key"],
  [["", "Users", "example", "file"].join("/"), "local user directory"],
]) {
  assert.equal(checkText(value), reason);
}
assert.equal(checkText("contactus@alpineindiaproject.com"), undefined);
assert.equal(checkText("example@users.noreply.github.com"), undefined);
assert(isNoReply("123+dependabot[bot]@users.noreply.github.com"));
assert(!isNoReply(["dependabot[bot]", "example.invalid"].join("@")));
assert(!isNoReply("contactus@alpineindiaproject.com"));

const privateAddress = ["person", "example.invalid"].join("@");
const knownAuthors = new Set([privateAddress]);
assert.equal(checkIdentity(privateAddress, "noreply@github.com"), "reject");
assert.equal(checkIdentity(privateAddress, "noreply@github.com", knownAuthors), "reused");
assert.equal(checkIdentity(privateAddress, "noreply@github.com", new Set()), "reject");
assert.equal(checkIdentity(privateAddress, privateAddress, knownAuthors), "reject");
assert.equal(checkIdentity("example@users.noreply.github.com", "noreply@github.com"), "accept");

const support = ["support", "github.com"].join("@");
const signoff = "Signed-off-by: dependabot[bot] <" + support + ">";
assert.equal(checkCommitMessage("Bump package\n\n" + signoff + "\n"), undefined);
assert.equal(checkText(signoff), "unapproved email");
assert.equal(checkCommitMessage(support), "unapproved email");
assert.equal(checkCommitMessage(signoff.replace("dependabot[bot]", "someone")), "unapproved email");
assert.equal(checkCommitMessage(signoff.replace(support, privateAddress)), "unapproved email");
assert.equal(checkCommitMessage(privateAddress + "\n" + signoff), "unapproved email");
assert.equal(checkCommitMessage(signoff + "\n" + privateAddress), "unapproved email");
