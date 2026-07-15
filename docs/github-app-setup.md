# GitHub authentication

Create a GitHub App scoped to one repository with read metadata and read/write
Contents and Pull requests. Install it only on the target repository. The MVP
adapter accepts a token through `GITHUB_TOKEN`; supply a short-lived installation
token from a sidecar/secret manager. Never commit the private key. Configure the
owner, repository, base branch and optional reviewers.
