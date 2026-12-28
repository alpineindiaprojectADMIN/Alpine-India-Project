import { scan } from "./privacy.mjs";

try {
  const issues = scan();
  if (issues.length) {
    console.error("Privacy review required:", issues.join(", "));
    process.exitCode = 1;
  } else {
    console.log("Tracked files, media metadata and new commit identities passed privacy checks.");
  }
} catch {
  console.error("Privacy check could not inspect all files. Check Git history, Perl and installed dependencies.");
  process.exitCode = 1;
}
