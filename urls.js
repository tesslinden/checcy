// Recognizing Reccy URLs and building their counterparts on other sites.

export const PROD_ORIGIN = "https://reccy.bighatbio.me";
export const LOCAL_ORIGIN = "http://local.bighatbio.me:3000";

// A devbox is served at branch-<hash>.bighatbio.me, where <hash> is the first
// 8 hex characters of the SHA-256 of its branch name (see `bh devbox`).
const DEVBOX_HASH_LENGTH = 8;
const DEVBOX_HOST_PATTERN = /^branch-([0-9a-f]{8})\.bighatbio\.me$/;

export const SiteKind = Object.freeze({
    Prod: "prod",
    Devbox: "devbox",
    Local: "local",
});

export const TargetKind = Object.freeze({
    Devbox: "devbox",
    Local: "local",
});

export function devboxOrigin(hash) {
    return `https://branch-${hash}.bighatbio.me`;
}

function parseUrl(text) {
    try {
        return new URL(text);
    } catch {
        return null;
    }
}

// Everything after the origin: path, query and fragment.
function pathAndAfter(url) {
    return `${url.pathname}${url.search}${url.hash}`;
}

// Returns { kind, hash?, path } for a Reccy page, or null for any other URL.
export function parseReccyUrl(text) {
    const url = parseUrl(text);
    if (!url) {
        return null;
    }
    const path = pathAndAfter(url);
    if (url.origin === PROD_ORIGIN) {
        return { kind: SiteKind.Prod, path };
    }
    if (url.origin === LOCAL_ORIGIN) {
        return { kind: SiteKind.Local, path };
    }
    const devboxMatch = url.protocol === "https:" && url.port === "" ? url.hostname.match(DEVBOX_HOST_PATTERN) : null;
    if (devboxMatch) {
        return { kind: SiteKind.Devbox, hash: devboxMatch[1], path };
    }
    return null;
}

export function targetOrigin(target) {
    return target.kind === TargetKind.Local ? LOCAL_ORIGIN : devboxOrigin(target.hash);
}

export async function branchHash(branch) {
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(branch));
    const hexBytes = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0"));
    return hexBytes.join("").slice(0, DEVBOX_HASH_LENGTH);
}

// Reads what someone typed to pick a devbox: a devbox URL (with or without
// https://) or a branch name. Returns { hash, branch } (branch is null for a
// URL), or null when the text can be neither.
export async function parseDevboxInput(text) {
    const trimmed = text.trim();
    if (trimmed === "") {
        return null;
    }
    const url = parseUrl(/^https?:\/\//.test(trimmed) ? trimmed : `https://${trimmed}`);
    const devboxMatch = url?.hostname.match(DEVBOX_HOST_PATTERN);
    if (devboxMatch) {
        return { hash: devboxMatch[1], branch: null };
    }
    if (/\s/.test(trimmed) || trimmed.includes("bighatbio.")) {
        return null;
    }
    return { hash: await branchHash(trimmed), branch: trimmed };
}

export function devboxLabel({ hash, branch }) {
    return branch ? `${branch} (${hash})` : `branch-${hash}`;
}
