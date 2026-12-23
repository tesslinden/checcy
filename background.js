import { LOCAL_ORIGIN, PROD_ORIGIN, SiteKind, TargetKind, devboxLabel, parseReccyUrl, targetOrigin } from "./urls.js";
import {
    LOCAL_TARGET,
    MAX_REMEMBERED_DEVBOXES,
    devboxTarget,
    isSameTarget,
    loadState,
    saveState,
    withActiveDevbox,
    withTarget,
} from "./state.js";

const MenuId = Object.freeze({
    Local: "target-local",
    Picker: "open-picker",
});
const DEVBOX_MENU_ID_PREFIX = "target-devbox-";

// Clicking the button opens the counterpart of the current page in a new tab:
// prod for a devbox or local page (and that site becomes the target), the
// target for a prod page.
chrome.action.onClicked.addListener(async (tab) => {
    const site = parseReccyUrl(tab.url ?? "");
    if (!site) {
        return;
    }
    const state = await loadState();
    if (site.kind === SiteKind.Prod) {
        if (!state.target) {
            await chrome.runtime.openOptionsPage();
            return;
        }
        openNextTo(tab, `${targetOrigin(state.target)}${site.path}`);
        return;
    }
    const nextState =
        site.kind === SiteKind.Devbox ? withActiveDevbox(state, site.hash) : withTarget(state, LOCAL_TARGET);
    await saveState(nextState);
    openNextTo(tab, `${PROD_ORIGIN}${site.path}`);
});

function openNextTo(tab, url) {
    chrome.tabs.create({ windowId: tab.windowId, index: tab.index + 1, url });
}

chrome.contextMenus.onClicked.addListener(async ({ menuItemId }) => {
    if (menuItemId === MenuId.Picker) {
        await chrome.runtime.openOptionsPage();
        return;
    }
    const target = menuItemId === MenuId.Local ? LOCAL_TARGET : devboxTargetFromMenuId(menuItemId);
    if (!target) {
        return;
    }
    await saveState(withTarget(await loadState(), target));
    // Clicking the checked item unchecks it, and storage does not report a
    // save that changes nothing, so redraw here too.
    refreshUi();
});

function devboxTargetFromMenuId(menuItemId) {
    const id = String(menuItemId);
    return id.startsWith(DEVBOX_MENU_ID_PREFIX) ? devboxTarget(id.slice(DEVBOX_MENU_ID_PREFIX.length)) : null;
}

chrome.runtime.onInstalled.addListener(refreshUi);
chrome.runtime.onStartup.addListener(refreshUi);
chrome.storage.onChanged.addListener((_changes, areaName) => {
    if (areaName === "local") {
        refreshUi();
    }
});

// Redraws run one at a time, so two of them never create the same menu item.
let pendingUiUpdate = Promise.resolve();

function refreshUi() {
    pendingUiUpdate = pendingUiUpdate.then(drawUi).catch((error) => console.error("checcy: redraw failed", error));
}

async function drawUi() {
    const state = await loadState();
    await drawMenu(state);
    await drawButton(state);
}

async function drawMenu({ target, devboxes }) {
    await chrome.contextMenus.removeAll();
    // Checkboxes rather than radio items: Chrome checks the first radio item
    // of a group when none is checked, which would misreport an empty target.
    const menuItems = [
        ...devboxes.slice(0, MAX_REMEMBERED_DEVBOXES).map((devbox) => ({
            id: `${DEVBOX_MENU_ID_PREFIX}${devbox.hash}`,
            title: devboxLabel(devbox),
            type: "checkbox",
            checked: isSameTarget(target, devboxTarget(devbox.hash)),
        })),
        { id: MenuId.Local, title: "Local Reccy", type: "checkbox", checked: isSameTarget(target, LOCAL_TARGET) },
        { id: MenuId.Picker, title: "Choose or manage devboxes…" },
    ];
    for (const menuItem of menuItems) {
        chrome.contextMenus.create({ ...menuItem, contexts: ["action"] }, () => {
            if (chrome.runtime.lastError) {
                console.error("checcy: menu item not created", chrome.runtime.lastError.message);
            }
        });
    }
}

async function drawButton({ target, devboxes }) {
    await chrome.action.setBadgeBackgroundColor({ color: "#4b5563" });
    if (!target) {
        await chrome.action.setBadgeText({ text: "" });
        await chrome.action.setTitle({ title: "checcy: no devbox chosen yet" });
        return;
    }
    if (target.kind === TargetKind.Local) {
        await chrome.action.setBadgeText({ text: "loc" });
        await chrome.action.setTitle({ title: `checcy: prod ⇄ ${LOCAL_ORIGIN}` });
        return;
    }
    const devbox = devboxes.find((remembered) => remembered.hash === target.hash) ?? { hash: target.hash, branch: null };
    await chrome.action.setBadgeText({ text: target.hash.slice(0, 4) });
    await chrome.action.setTitle({ title: `checcy: prod ⇄ ${devboxLabel(devbox)}` });
}
