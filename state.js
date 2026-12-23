// Which site checcy opens prod pages on, and the devboxes it remembers.
//
// Stored in chrome.storage.local as:
//   target:   { kind: "devbox", hash } | { kind: "local" } | null
//   devboxes: [{ hash, branch }], most recently activated first; branch is
//             null until someone types the branch name in the devbox picker.

import { TargetKind } from "./urls.js";

// The action's right-click menu takes at most 6 top-level items: these
// devboxes, plus local Reccy and the picker.
export const MAX_REMEMBERED_DEVBOXES = 4;

export async function loadState() {
    const { target = null, devboxes = [] } = await chrome.storage.local.get(["target", "devboxes"]);
    return { target, devboxes };
}

export async function saveState({ target, devboxes }) {
    await chrome.storage.local.set({ target, devboxes });
}

export function devboxTarget(hash) {
    return { kind: TargetKind.Devbox, hash };
}

export const LOCAL_TARGET = Object.freeze({ kind: TargetKind.Local });

export function isSameTarget(first, second) {
    return first?.kind === second?.kind && first?.hash === second?.hash;
}

// Makes the devbox the target and moves it to the front of the remembered
// list. A known branch name is kept unless a new one is given.
export function withActiveDevbox({ devboxes }, hash, branch = null) {
    const previous = devboxes.find((devbox) => devbox.hash === hash);
    const activeDevbox = { hash, branch: branch ?? previous?.branch ?? null };
    const otherDevboxes = devboxes.filter((devbox) => devbox.hash !== hash);
    return {
        target: devboxTarget(hash),
        devboxes: [activeDevbox, ...otherDevboxes].slice(0, MAX_REMEMBERED_DEVBOXES),
    };
}

// Switches the target without reordering the remembered devboxes.
export function withTarget({ devboxes }, target) {
    return { target, devboxes };
}

// Forgets a devbox. If it was the target, the next remembered devbox takes
// over, or nothing if none is left.
export function withoutDevbox({ target, devboxes }, hash) {
    const remainingDevboxes = devboxes.filter((devbox) => devbox.hash !== hash);
    if (!isSameTarget(target, devboxTarget(hash))) {
        return { target, devboxes: remainingDevboxes };
    }
    const nextDevbox = remainingDevboxes[0];
    return { target: nextDevbox ? devboxTarget(nextDevbox.hash) : null, devboxes: remainingDevboxes };
}
