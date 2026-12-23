import { LOCAL_ORIGIN, devboxLabel, parseDevboxInput } from "./urls.js";
import {
    LOCAL_TARGET,
    devboxTarget,
    isSameTarget,
    loadState,
    saveState,
    withActiveDevbox,
    withTarget,
    withoutDevbox,
} from "./state.js";

const form = document.getElementById("devbox-form");
const input = document.getElementById("devbox-input");
const formMessage = document.getElementById("form-message");
const targetList = document.getElementById("target-list");

form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const devbox = await parseDevboxInput(input.value);
    if (!devbox) {
        formMessage.textContent = "Enter a devbox URL (https://branch-xxxxxxxx.bighatbio.me/…) or a branch name.";
        return;
    }
    await saveState(withActiveDevbox(await loadState(), devbox.hash, devbox.branch));
    input.value = "";
    formMessage.textContent = "";
});

chrome.storage.onChanged.addListener((_changes, areaName) => {
    if (areaName === "local") {
        render();
    }
});

render();

async function render() {
    const state = await loadState();
    const devboxRows = state.devboxes.map((devbox) =>
        targetRow({
            label: devboxLabel(devbox),
            target: devboxTarget(devbox.hash),
            state,
            onRemove: () => saveState(withoutDevbox(state, devbox.hash)),
        }),
    );
    const localRow = targetRow({ label: `Local Reccy (${LOCAL_ORIGIN})`, target: LOCAL_TARGET, state });
    targetList.replaceChildren(...devboxRows, localRow);
}

function targetRow({ label, target, state, onRemove = null }) {
    const row = document.createElement("li");
    const isActive = isSameTarget(state.target, target);
    row.classList.toggle("active", isActive);

    const labelElement = document.createElement("span");
    labelElement.className = "label";
    labelElement.textContent = label;
    row.append(labelElement);

    if (!isActive) {
        row.append(button("Make target", () => saveState(withTarget(state, target))));
    }
    if (onRemove) {
        row.append(button("Forget", onRemove));
    }
    return row;
}

function button(text, onClick) {
    const buttonElement = document.createElement("button");
    buttonElement.type = "button";
    buttonElement.textContent = text;
    buttonElement.addEventListener("click", onClick);
    return buttonElement;
}
