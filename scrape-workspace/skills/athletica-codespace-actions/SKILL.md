---
name: athletica-codespace-actions
description: Create and drive a GitHub Codespace from a GitHub Actions workflow using the CHATGPT secret — create, wait, run commands, delete. Use when the owner asks to run work in a Codespace, to use Codespaces from Actions, or to test the CHATGPT secret.
---

# Codespace from GitHub Actions

A GitHub Actions workflow can create a Codespace, run commands inside it, and delete it. The workflow authenticates with the repo secret `CHATGPT`, not with the default `GITHUB_TOKEN`.

## The secret

`CHATGPT` is a classic PAT owned by `REMAREMA6`. Its only scope is `codespace`. That is enough.

Tested end to end on `REMAREMA6/athletica` (3 Dec 2026): create, wait, ssh, delete all worked.

## The method that works

Create with the numeric `repository_id` and a JSON body. Do **not** use `--repo owner/name`: without the `repo` scope that path fails with `HTTP 404 ... needs the "repo" scope`.

Get the id with the default token, then create with `CHATGPT`:

```yaml
name: codespace-run

on:
  workflow_dispatch:

permissions:
  contents: read

jobs:
  run:
    runs-on: ubuntu-latest
    steps:
      - name: Repo id
        id: repo
        env:
          GH_TOKEN: ${{ github.token }}
        run: echo "id=$(gh api repos/$GITHUB_REPOSITORY --jq .id)" >> "$GITHUB_OUTPUT"

      - name: Create codespace
        env:
          GH_TOKEN: ${{ secrets.CHATGPT }}
        run: |
          gh api -X POST user/codespaces --input - <<JSON
          {"repository_id":${{ steps.repo.outputs.id }},"branch":"main","idle_timeout_minutes":10,"retention_period_minutes":60}
          JSON

      - name: Wait until available
        env:
          GH_TOKEN: ${{ secrets.CHATGPT }}
        run: |
          for i in $(seq 1 40); do
            S=$(gh api "user/codespaces/$CS" --jq .state)
            echo "state: $S"
            [ "$S" = "Available" ] && break
            sleep 10
          done

      - name: Run a command inside it
        env:
          GH_TOKEN: ${{ secrets.CHATGPT }}
        run: gh codespace ssh --codespace "$CS" -- 'echo HELLO; uname -sr'

      - name: Delete it
        if: always()
        env:
          GH_TOKEN: ${{ secrets.CHATGPT }}
        run: gh codespace delete --codespace "$CS" --force
```

Capture the name from the create response (`.name`) into `$CS` — for example with `gh api ... --jq .name >> "$GITHUB_ENV"`.

## What does not work

- `gh codespace create --repo owner/name` with `CHATGPT` — needs `repo` scope.
- Creating with the default `GITHUB_TOKEN` — `you cannot create codespaces with that repository`.
- `"machine":"basicLinux32"` — invalid. The valid name is `basicLinux32gb` (2 cores, 8 GB, 32 GB). Omit `machine` to take the default.

## Rules

- Use `GH_TOKEN`, never `GITHUB_TOKEN`, for anything Codespace.
- Never echo the secret value. `${#GH_TOKEN}` for length is fine.
- Always delete a Codespace you created (`if: always()`), or it burns quota.
- Codespaces bill separately from Actions minutes.
- Idle timeout stops it; `retention_period_minutes` deletes it after.
- Run with `gh workflow run <name> --repo REMAREMA6/athletica`, then `gh run watch <id>`.

## Verified commands

```bash
gh api user/codespaces --jq '.[] | "\(.name) \(.state)"'
gh api "user/codespaces/NAME" --jq .state
gh codespace ssh --codespace NAME -- 'command'
gh codespace delete --codespace NAME --force
```