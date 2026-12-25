# Security Policy

## Supported Versions

Security fixes are applied to the latest released version on the default branch.

## Reporting a Vulnerability

Please do not report security vulnerabilities through public GitHub issues.

After this repository is published on GitHub, report vulnerabilities privately through GitHub Security Advisories (the repository's **Security → Report a vulnerability** flow). Include:

- affected WhyWeave version and platform;
- reproduction steps or a proof of concept;
- potential impact;
- any suggested mitigation.

Avoid including real prompts, source code, credentials, tokens, API keys, or personal data in reports or screenshots. Use synthetic data where possible.

## Sensitive Data Boundaries

WhyWeave is local-first:

- Hook captures persist only allowlisted event fields and exclude common dependency/build directories, likely secret files, binary files, and large files.
- Project spaces, indexes, Hook captures, snapshots, confirmation records, and project materials stay in the local application user data directory.
- Third-party model requests are sent only after explicit configuration and user-triggered generation or inference.
- Do not include API keys, tokens, or machine-specific secrets in commits, issue reports, logs, or screenshots.
