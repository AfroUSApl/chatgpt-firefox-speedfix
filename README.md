# ChatGPT Firefox SpeedFix (chatgpt.com)

A lightweight Firefox extension that makes **very large ChatGPT conversations** feel fast again by applying an **Android-like approach**:

- Keep only the most recent **N** messages fully rendered (**Keep expanded**)
- Replace older messages with small **placeholders** (**Hide older**)
- Click a placeholder to expand a specific older message when needed
- Toolbar popup for quick control (pin to toolbar)

> Works only on `chatgpt.com` by design.

---

## Why this exists

Long ChatGPT threads can become extremely slow in desktop browsers (Firefox/Chrome), especially on low-power devices like a Raspberry Pi.  
The root cause is usually **huge DOM + expensive reflow/re-render**.

This extension reduces the live DOM workload by hiding older turns and keeping only a small “active window” of the newest messages.

---

## Features

- ✅ **Toolbar button** (can be pinned)
- ✅ **Enabled** toggle
- ✅ **Keep expanded** (e.g. 3 / 5 / 20 / 40)
- ✅ **Hide older** mode for best performance
- ✅ Auto-applies after page refresh and when new messages arrive
- ✅ No network calls, no tracking, no analytics

---

## Installation (Temporary / Dev)

### Firefox (PC / Linux / Raspberry Pi)
1. Download or clone this repository.
2. Open Firefox and go to: `about:debugging`
3. Click **This Firefox**
4. Click **Load Temporary Add-on…**
5. Select `manifest.json` from this repo folder
6. Open `chatgpt.com` and use the toolbar icon to configure settings

> Note: Temporary add-ons are removed after restarting Firefox.

---

## Recommended settings

### Raspberry Pi 5
- **Keep expanded:** `3–10`
- **Hide older:** ✅ ON

### Desktop PC
- **Keep expanded:** `20–60`
- **Hide older:** ✅ ON (still recommended)

---

## Project structure
chatgpt-firefox-speedfix/
├─ manifest.json
├─ background.js
├─ content.js
├─ popup.html
└─ popup.js

- `content.js` injects the “hide older / keep expanded” behaviour on `chatgpt.com`
- `popup.*` provides a toolbar UI to change settings
- `background.js` ensures defaults exist and serves settings to the content script

---

## Privacy

This extension:
- does **not** send data anywhere
- does **not** collect analytics
- does **not** make external requests

Everything runs locally inside your browser.

---

## Troubleshooting

### Settings don’t persist / popup looks empty
Ensure you’re using the provided `popup.js` and `background.js` with the `api` wrapper:
```js
const api = (typeof browser !== "undefined") ? browser : chrome;
```

ChatGPT UI changed and buttons/placeholders appear wrong

### ChatGPT updates its DOM occasionally.
If the extension stops detecting message blocks correctly, tweak the selector logic in content.js (getTurnNodes()).

### License

MIT (recommended) — feel free to modify and share.

### Disclaimer

This project is not affiliated with OpenAI.
It modifies the page locally in your browser to improve performance.
