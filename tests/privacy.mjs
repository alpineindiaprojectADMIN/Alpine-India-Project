import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { lstatSync, readFileSync } from "node:fs";
import exiftool from "exiftool-vendored.pl";

const publicEmail = "contactus@alpineindiaproject.com";
const noReply = /^(?:noreply@github\.com|(?:\d+\+)?[a-z\d-]+(?:\[bot\])?@users\.noreply\.github\.com)$/i;
export const isNoReply = address => noReply.test(address);
const email = /[\w.+%-]+@[a-z\d-]+(?:\.[a-z\d-]+)+/gi;
const sensitiveName = /(?:^|\/)(?:\.env(?:\..*)?|\.aws|\.ssh|\.netrc|\.npmrc|credentials(?:[._-].*)?|secrets?(?:[._-].*)?|id_(?:rsa|ed25519|ecdsa).*|.*\.(?:pem|key|pfx|p12|jks|keystore|tfstate(?:\..*)?|sqlite\d*|sql))(?:\/|$)/i;
const privatePatterns = [
  ["AWS account number", /(?<![\w])\d{12}(?![\w])/],
  ["local user directory", /(?:\/Users\/|\/home\/|[a-z]:\\Users\\)[^/\\\s]+[/\\]/i],
  ["credential in URL", /:\/\/[^\s/@:]+:[^\s/@]+@/],
  ["GitHub credential", /\b(?:gh[pousr]_[a-z\d]{36,}|github_pat_[\w]{40,})\b/i],
  ["private key", /-----BEGIN (?:[A-Z0-9 ]+ )?PRIVATE KEY-----/],
  ["possible international phone number", /(?:^|\s)\+[1-9]\d{0,2}(?:[ .()-]*\d){8,12}\b/],
];
// Exactly the reviewed Inter 0.4.3 package files, including their metadata.
// All other unknown binaries still fail, including renamed or modified fonts.
const inter = new Map([
  ["app/Inter_400Regular.ttf", "a414b48aa577ef2c62ebb135341ddeef33ee26a4f5dc9f787f93c1aab08ebb50"],
  ["app/Inter_700Bold.ttf", "fbe825cbfc749317f57a1433d3905aa9d3f388732fd29b8e8a36f34845e3bc3e"],
  ["app/Inter_800ExtraBold.ttf", "1b9fab96ffc7bca31a9d4cd4d660cce80b94695908ec7613afdece2b8cf803c2"],
]);
export function reviewedFont(path, bytes) {
  return inter.has(path) && createHash("sha256").update(bytes).digest("hex") === inter.get(path);
}
const media = /\.(?:png|webp|heic|avif|jpe?g|gif|tiff?|mp4|mov|webm|m4v|pdf)$/i;
const privateTag = /^(?:GPS.*|Location.*|Author|Artist|Creator|OwnerName|CameraOwnerName|.*SerialNumber|Ads.*|Email|Contact|Error)$/i;

export function checkName(path) {
  if (sensitiveName.test(path)) return "private filename";
  return checkText(path);
}

export function checkText(text) {
  for (const address of text.match(email) ?? []) {
    if (address.toLowerCase() !== publicEmail && !isNoReply(address)) return "unapproved email";
  }
  return privatePatterns.find(([, pattern]) => pattern.test(text))?.[0];
}

// Dependabot includes this public support address in its standard Git trailer.
// Keep the exception out of file scans and all other message text.
export function checkCommitMessage(message) {
  return checkText(message.replace(/^Signed-off-by: dependabot\[bot\] <support@github\.com>$/gm, ""));
}

export function checkMedia(bytes) {
  const [tags] = JSON.parse(execFileSync("perl", [exiftool, "-config", "", "-j", "-a", "-G1", "-"], {
    input: bytes, stdio: ["pipe", "pipe", "pipe"], maxBuffer: 8 * 1024 * 1024,
  }));
  if (Object.keys(tags).some(key => privateTag.test(key.split(":").pop()))) return "private media metadata";
  return checkText(JSON.stringify(tags));
}

function git(...args) {
  return execFileSync("git", args, { encoding: "utf8", stdio: "pipe" });
}

// New contributor commits must always use no-reply identities. On a completed
// GitHub web merge only, distinguish a repeated author from a newly exposed one.
export function checkIdentity(author, committer, previousMainAuthors = new Set()) {
  if (!isNoReply(committer)) return "reject";
  if (isNoReply(author)) return "accept";
  if (committer === "noreply@github.com" && previousMainAuthors.has(author)) return "reused";
  return "reject";
}

function contributionRange() {
  // A pull_request checkout is GitHub's temporary merge of base and head.
  if (process.env.GITHUB_EVENT_NAME === "pull_request") {
    return { revisions: ["HEAD^1..HEAD^2"] };
  }
  if (process.env.GITHUB_EVENT_NAME === "push" && process.env.GITHUB_REF === "refs/heads/main") {
    const { before } = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH, "utf8"));
    if (!/^[0-9a-f]{40}$/.test(before)) throw new Error("Invalid push base");
    if (/^0+$/.test(before)) return { revisions: ["HEAD"] };
    return { revisions: [before + "..HEAD"], previousMain: before };
  }
  // Prefer the project remote over a contributor's potentially outdated fork.
  for (const base of ["refs/remotes/upstream/main", "refs/remotes/origin/main"]) {
    try {
      git("rev-parse", "--verify", base);
      return { revisions: [base + "..HEAD"] };
    } catch {
      // A standalone repository may have no remotes.
    }
  }
  return { revisions: ["HEAD"] };
}

export function scan() {
  const issues = new Set();
  function record(reason) {
    if (reason) issues.add(reason);
  }
  function inspect(path, bytes) {
    if (inter.has(path)) {
      if (!reviewedFont(path, bytes)) record("unreviewed font");
    } else if (media.test(path)) record(checkMedia(bytes));
    else if (bytes.includes(0)) record("unreviewed binary");
    else record(checkText(bytes.toString()));
  }

  // Never print matches, file names or user-supplied metadata to a public CI log.
  for (const file of git("ls-files", "-z").split("\0").filter(Boolean)) {
    record(checkName(file));
    if (!lstatSync(file).isFile()) {
      record("symlink or unsupported file");
      continue;
    }
    inspect(file, readFileSync(file));
  }

  const { revisions, previousMain } = contributionRange();
  const existing = previousMain
    ? new Set(git("log", "--format=%ae", previousMain).trim().split("\n"))
    : new Set();
  const log = git("log", "-z", "--format=%ae%x00%ce%x00%B", ...revisions).split("\0");
  for (let i = 0; i < log.length - 1; i += 3) {
    const [author, committer, message] = log.slice(i, i + 3);
    const result = checkIdentity(author, committer, existing);
    if (result === "reused") {
      console.warn("GitHub reused a public author identity on main. Review web email privacy settings.");
    } else if (result === "reject") {
      record("use GitHub no-reply commit email");
    }
    record(checkCommitMessage(message));
  }

  // Check each new version once, including files deleted before the PR's final commit.
  const changes = git("log", "--format=", "--no-abbrev", "--raw", "-z", "-m",
    "--no-renames", "--diff-filter=AMT", ...revisions).split("\0");
  const seen = new Set();
  for (let i = 0; i < changes.length - 1; i += 2) {
    const [, mode, , id] = changes[i].split(" ");
    const path = changes[i + 1];
    record(checkName(path));
    if (!["100644", "100755"].includes(mode)) {
      record("symlink or unsupported file");
      continue;
    }
    const key = id + ":" + (inter.has(path) ? path : media.test(path));
    if (seen.has(key)) continue;
    seen.add(key);
    inspect(path, execFileSync("git", ["cat-file", "blob", id], {
      stdio: "pipe", maxBuffer: 110 * 1024 * 1024,
    }));
  }
  return [...issues];
}
