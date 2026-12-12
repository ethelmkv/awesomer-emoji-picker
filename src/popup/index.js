/**
 * Starter module for popup.
 *
 */

import { tips } from "/common/modules/data/Tips.js";
import * as RandomTips from "/common/modules/RandomTips/RandomTips.js";
import * as EnvironmentDetector from "/common/modules/EnvironmentDetector/EnvironmentDetector.js";
import * as EmojiPicker from "./module/EmojiPicker.js";

/**
 * Creates the emoji picker.
 *
 * @private
 * @returns {Promise}
 */
function createPicker() {
    return EmojiPicker.init();
}

/**
 * Emoji Mart renders asynchronously and can try to autofocus before the popup opens.
 * Retry for up to a second until the search field can receive keyboard input.
 *
 * @param {HTMLElement} picker The emoji-mart component.
 * @param {number} [retries] Remaining attempts at 50 ms intervals.
 */
function focusSearch(picker, retries = 20) {
    const { shadowRoot } = picker;
    // Leave focus alone if Emoji Mart set it or the user already tabbed away.
    const activeElement = document.activeElement === picker ? shadowRoot?.activeElement : document.activeElement;
    if (activeElement && activeElement !== document.body && document.hasFocus()) {
        return;
    }

    const input = shadowRoot?.querySelector("input[type=search]");
    if (input instanceof HTMLInputElement) {
        input.focus({ preventScroll: true });
        if (shadowRoot?.activeElement === input && document.hasFocus()) {
            return;
        }
    }

    if (retries > 0) {
        setTimeout(() => focusSearch(picker, retries - 1), 50);
    }
}

/**
 * Resizes the element so it does not overflow anymore or alternatively moves it down.
 *
 * Only works on {@see EmojiPicker}/emoji-mart.
 *
 * @param {HTMLElement} emojiMartComponent
 * @param {symbol} popupType
 */
function centerOrResizeDependingOnOverflowOrUnderflow(emojiMartComponent, popupType) {
    console.info("Detected popup type", popupType, ", centering picker.");
    emojiMartComponent.style.removeProperty("border");
    document.body.classList.add("center-picker");

    // setAttribute with boolean flags does not work
    // see https://github.com/missive/emoji-mart/issues/992
    emojiMartComponent.setAttribute("dynamicWidth", "true");
    // @ts-ignore
    emojiMartComponent.props.dynamicWidth = true;
}

EmojiPicker.initEmojiMartStorage();
createPicker().then(async () => {
    // adjust with of picker, if it overflows
    await EnvironmentDetector.waitForPopupOpen().catch(() => {}); // ignore errors
    const popupType = EnvironmentDetector.getPopupType();
    const emojiMartComponent = document.querySelector("em-emoji-picker");

    if (!(emojiMartComponent instanceof HTMLElement)) {
        throw new TypeError("Emoji-mart component is not created, but should already have been!");
    }

    focusSearch(emojiMartComponent);

    if (popupType === EnvironmentDetector.POPUP_TYPE.OVERFLOW ||
        popupType === EnvironmentDetector.POPUP_TYPE.NEW_PAGE) {
        // WORKAROUND: Needs to execute when the element has been rendered already, otherwise the overflow detection fails.
        // TODO: may need to be changed into a MutationObserver or so.
        setTimeout(() => {
            centerOrResizeDependingOnOverflowOrUnderflow(emojiMartComponent, popupType);
        }, 100);
    } else {
        document.body.classList.add("in-popup");
    }

    setTimeout(() => {
        document.body.classList.add("loaded");
    }, 200);
});

RandomTips.init(tips).then(() => {
    RandomTips.setContext("popup");
    RandomTips.showRandomTipIfWanted();
});
