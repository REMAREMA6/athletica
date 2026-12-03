---
name: athletica-codespace-actions
description: Drive a GitHub Codespace from a GitHub Actions workflow using the CHATGPT secret — list, run commands, create and delete. Use when the owner asks to run work in a Codespace, to use Codespaces from Actions, or to test the CHATGPT secret.
---

# Codespace from GitHub Actions

A GitHub Actions workflow can create and drive a Codespace. The workflow authenticates with the repo secret `CHATGPT`, not with the default `GITHUB_TOKEN`.

## The secret

`CHATGPT` is a classic PAT owned by `REMAREMA6`. Its only scope is `codespace`.

Tested on `REMAREMA6/athletica` (3 Dec 2026):

- Works: `gh codespace list`, `gh codespace view`, `gh codespace ssh -- <command>`, `gh codespace delete`.
- Fails: `gh codespace create` — `HTTP 404 ... This API operation needs the "repo" scope`.

Creating a Codespace needs `repo` **and** `codespace`. Operating an existing one needs only `codespace`.

To fix creation, the owner must either add `repo` to the `CHATGPT` PAT or add a second secret with `repo` + `codespace`. Do not edit the secret yourself.

## Workflow template

```yaml
name: codespace-run

on:
  workflow_dispatch:

permissions:
  contents: read

jobs:
  run:
    runs-on: ubuntu-latest
    env:
      GH_TOKEN: ${{ secrets.CHATGPT }}
    steps:
      - name: List codespaces
        run: gh codespace list --json name,repository,state,displayName

      - name: Run a command in a codespace
        run: |
          gh codespace ssh --codespace "<codespace-name>" -- \
            'echo HELLO; uname -sr; pwd'

      - name: Delete a codespace you created
        if: always()
        run: gh codespace delete --codespace "<codespace-name>" --force || true
```

Creating one (only once the token has `repo` + `codespace`):

```yaml
      - name: Create
        run: |
          OUT=$(gh codespace create \
            --repo "$GITHUB_REPOSITORY" \
            --branch main \
            --machine basicLinux32 \
            --idle-timeout 10m \
            --retention-period 1h)
          CS_NAME=$(echo "$OUT" | tail -n1 | tr -d '\r')
          echo "CS_NAME=$CS_NAME" >> "$GITHUB_ENV"

      - name: Wait until available
        run: |
          for i in $(seq 1 30); do
            S=$(gh codespace view --codespace "$CS_NAME" --json state --jq .state)
            echo "state: $S"
            [ "$S" = "Available" ] && break
            sleep 10
          done
```

## Rules

- Use `GH_TOKEN`, never `GITHUB_TOKEN`. The default token cannot touch Codespaces.
- Never echo or print the secret value. `${#GH_TOKEN}` for length is fine.
- Always delete a Codespace you created (`if: always()`), or it burns quota.
- Codespaces bill separately from Actions minutes.
- Idle timeout stops the Codespace; `--retention-period` deletes it after.
- Keep `--machine basicLinux32` unless more power is genuinely needed.
- Run the workflow with `gh workflow run <name> --repo REMAREMA6/athletica`, then `gh run watch <id>`.

## Verified commands

```bash
gh codespace list --json name,repository,state,displayName
gh codespace view --codespace NAME --json state --jq .state
gh codespace ssh --codespace NAME -- 'command'
gh codespace delete --codespace NAME --force
```