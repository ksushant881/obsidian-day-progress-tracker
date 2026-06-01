# Day Progress Tracker (Obsidian Plugin)

Keep track of how much time is left in the day, month, and year with a premium, highly aesthetic progress dashboard and a live-updating status bar countdown widget.

Whether you want to maximize your daily efficiency, track specific work/office hours, or reflect on broader timelines (months and years), this plugin blends seamlessly into your Obsidian workspace.

---

## 🌟 Key Features

*   📅 **"Today" Progress Tracking:** A premium visual SVG radial progress ring showing what percentage of the standard 24-hour day has elapsed, coupled with a live-updating countdown.
*   💼 **"Office" Hours Schedule:** Easily define and toggle specific office/work hours (e.g. `09:00` to `17:00`). The tracker will dynamically display countdown metrics tailored to your active work day!
*   📊 **Month & Year Progress Bars:** Two elegant linear progress bars tracking broader timelines:
    *   **Month Tracker:** Dynamically calculates days in the current month (28, 29, 30, or 31 days) with a countdown footer (e.g. `June elapsed | 29d 10h left`).
    *   **Year Tracker:** Automatically handles leap years (365 vs. 366 days) with a countdown footer (e.g. `2026 elapsed | 213d 10h left`).
*   ⏳ **Compact Status Bar Widget:** Real-time ticking percentage and hours remaining in the bottom right corner (fully customizable format, e.g. `⏳ 56% done (3h 12m left)`).
*   ⌨️ **Quick Markdown Cursor Insertion:** Insert your live tracking status instantly at your active typing cursor as bold Markdown text (e.g., `⏳ **Day Progress:** 62.5% complete (2h 15m remaining)`) by pressing a hotkey or choosing it in the Command Palette.
*   🎨 **Aesthetic Dark/Light Theme Integration:** Uses standard Obsidian theme CSS variables, boasting elegant glassmorphic effects, soft shadows, and smooth ease-out progress animations.

---

## 🛠️ Installation

### 1. Via Community Plugins (Coming Soon!)
Once the plugin is approved in the community directory:
1. Open **Settings** inside Obsidian.
2. Navigate to **Community plugins** -> **Browse**.
3. Search for `Day Progress Tracker`.
4. Click **Install**, then **Enable**.

### 2. Manual Installation
For immediate testing or manual deployment:
1. Navigate to your vault's plugin directory: `.obsidian/plugins/`. (Create the `plugins` folder if it is missing).
2. Create a folder named `day-progress-tracker`.
3. Download the latest release from the [Releases](https://github.com/ksushant881/day-progress-tracker/releases) page and copy the following files into that folder:
   * `manifest.json`
   * `main.js`
   * `styles.css`
4. Open **Settings** -> **Community plugins** in Obsidian, click the reload icon, and toggle **Day Progress Tracker** to **ON**.

---

## ⚙️ Configuration & Customization

Open Obsidian settings and go to **Day Progress Tracker** to configure:
*   **Use Office Schedule:** Toggle work hour tracking.
*   **Office Start Time:** Start time of your work day in 24h format (default: `09:00`).
*   **Office End Time:** End time of your work day in 24h format (default: `17:00`).
*   **Show Seconds:** Enable live ticking seconds inside the widgets.
*   **Show Status Bar Item:** Toggle the widget in the bottom right status bar.
*   **Status Bar Format:** Choose between three layout formats (Percentage only, time remaining only, or combined full display).

---

## ⌨️ Commands & Shortcuts

Open the Command Palette (`Ctrl/Cmd + P`) and search for:
*   `Show Day Progress Panel`: Opens/reveals the beautiful progress panel in the right sidebar.
*   `Insert Current Day Progress`: Inserts a bold Markdown representation of your current day/office progress at the cursor position. (Perfect for daily logs, work journals, or daily reflection files!).

---

## 📄 License

This plugin is licensed under the [MIT License](LICENSE).
