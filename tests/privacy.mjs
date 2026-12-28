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

export function scan() {
  const issues = new Set();
  function record(reason) {
    if (reason) issues.add(reason);
  }
  function inspect(path, bytes) {
    if (media.test(path)) record(checkMedia(bytes));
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

  // Existing identities are public history. Do not reprint them or require a force push.
  // The second boundary also works after a squash merge of the initial QC branch.
  const legacy = ["93511e025145c1ff985d3e00d1f329bbe948fc4f", "8106f064111703e62f9e7239adac2d401b806c41"];
  const exclusions = legacy.filter(id => {
    try { git("cat-file", "-e", id); return true; } catch { return false; }
  }).map(id => "^" + id);
  // Actions checks out a synthetic merge on pull_request. GitHub can reuse an old
  // author address for that commit. Check the actual commits on both sides.
  const revisions = process.env.GITHUB_EVENT_NAME === "pull_request" ? ["HEAD^1", "HEAD^2"] : ["HEAD"];
  const log = git("log", "-z", "--format=%H%x00%ae%x00%ce%x00%B", ...revisions, ...exclusions).split("\0");
  for (let i = 0; i < log.length - 1; i += 4) {
    const [id, author, committer, message] = log.slice(i, i + 4);
    // The initial squash copied historical addresses into its author and co-author
    // fields. Only those fields on that exact commit have already been reviewed.
    const initialSquash = id === "e44660af0a3a091ce674d8e863b29d6f36d07bac";
    if ((!initialSquash && !isNoReply(author)) || !isNoReply(committer)) {
      record("use GitHub no-reply commit email");
    }
    record(checkText(initialSquash ? message.replace(/^Co-authored-by: .*$/gm, "") : message));
  }

  // Check each new version once, including files deleted before the PR's final commit.
  const changes = git("log", "--format=", "--no-abbrev", "--raw", "-z", "-m",
    "--no-renames", "--diff-filter=AMT", "HEAD", ...exclusions).split("\0");
  const seen = new Set();
  for (let i = 0; i < changes.length - 1; i += 2) {
    const [, mode, , id] = changes[i].split(" ");
    const path = changes[i + 1];
    record(checkName(path));
    if (!["100644", "100755"].includes(mode)) {
      record("symlink or unsupported file");
      continue;
    }
    const key = id + ":" + media.test(path);
    if (seen.has(key)) continue;
    seen.add(key);
    inspect(path, execFileSync("git", ["cat-file", "blob", id], {
      stdio: "pipe", maxBuffer: 110 * 1024 * 1024,
    }));
  }
  return [...issues];
}
