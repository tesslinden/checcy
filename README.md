# checcy
Chrome extension to flip between prod Reccy and a devbox (or local) version of the same page.

## Use
- **On a devbox page** (`https://branch-<hash>.bighatbio.me/...`): click checcy to open the same page on prod
  (`https://reccy.bighatbio.me/...`) in a new tab. That devbox becomes checcy's target.
- **On a prod page:** click checcy to open the same page on the target. With no target yet, checcy opens its devbox
  picker.
- **The badge** shows the first 4 characters of the target devbox's hash (`loc` for local Reccy).
- **Right-click the icon** to switch target among the last 4 devboxes or local Reccy
  (`http://local.bighatbio.me:3000`), or to open the picker.
- **The picker** takes a devbox URL or a branch name. A devbox's hash is the first 8 hex characters of the SHA-256 of
  its branch name, so a branch name picks its devbox, and labels it with the branch from then on.

## Install
`chrome://extensions` → turn on Developer mode → Load unpacked → pick this folder. After pulling changes, press the
reload button on checcy's card.
