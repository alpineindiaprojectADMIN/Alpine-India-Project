# Community inbox

The site prepares a message in the visitor’s browser. It does not contact a server with form data, post to GitHub or store a profile. The visitor reviews the message and sends it through their own mail provider. Sender addresses are visible to the recipient. Copying uses the system clipboard. For long drafts, blocked clipboard access or a missing mail handler, use the visible text and public contact address. No receipt is inferred.

```mermaid
flowchart LR
  A[Private email] --> B[Check consent and duplicates]
  B --> C[Keep private]
  B --> D[Draft anonymous summary]
  D --> E[Human approval]
  E --> F[Public roadmap]
```

1. Only the designated moderator reads the mailbox. Apply provider spam filters. Do not follow unexpected links or attachments. Treat all text as untrusted. Do not paste it into AI tools. Assign an internal reference and keep correspondence and permission evidence separate from working summaries.
2. Compare the problem with the local backlog, roadmap and open and closed issues. Merge similar requests privately. Remove names, handles, links to personal accounts, health information, payment details, precise locations and other identifying context.
3. No explicit permission means private only. Even with permission, check anonymity, safety, intellectual property and factual evidence. Seek clarification privately before publication. The owner approves each public summary. Never copy original messages, contact data, images or consent into GitHub.
4. If consent is withdrawn, suspend publication, remove the summary through a reviewed change and explain public caching and history limits. Honour deletion requests, review retained data monthly and delete unnecessary contact records. Escalate leaks per [security](../SECURITY.md).

There is no server endpoint to rate-limit. The hidden field only discourages trivial automation. If email becomes inadequate, evaluate a small HTTPS function, such as an AWS Lambda endpoint behind API Gateway, against this workflow. Require approval for costs, retention, region and operator. Validate lengths and allowed categories server-side, throttle abuse, suppress body logs, separate encrypted contact records from a private moderation queue, use a scoped service role, and confirm receipt only after durable storage. Test failure, retries and deletion before replacing email.
