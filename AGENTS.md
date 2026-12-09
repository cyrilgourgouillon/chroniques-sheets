<!-- openwolf:begin -->
# OpenWolf

This project uses OpenWolf for context management. Read and follow .wolf/OPENWOLF.md at session start. Check .wolf/cerebrum.md before generating code. Grep .wolf/anatomy.md for a file's path before reading it (never read the whole index).
<!-- openwolf:end -->

# Verification before commits

Before creating a commit, use the Node version in `.nvmrc` and run `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, and the complete Playwright suite with `CI=1 npm run test:e2e`. Fix any failures and verify the full stack before committing.
