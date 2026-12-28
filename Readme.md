# 🌿 DigiWellness – Smart Browser Wellness Reminders

DigiWellness is a browser extension that encourages healthier browsing habits by reminding users to take regular eye, hydration, and movement breaks.

Instead of relying on fixed clock intervals, DigiWellness tracks active computer usage and automatically schedules wellness reminders.

## ✨ Features

- **Active Usage Tracking:** Tracks active computer usage and pauses tracking when the computer becomes idle.
- **Automatic Reminders:** Triggers wellness reminders after a configurable amount of active usage.
- **Three Wellness Activities:**
  - 👀 EYE – Eye relaxation exercises.
  - 💧 WATER – Hydration reminders.
  - 🧘 MOVE – Movement and stretching reminders.
- **Interactive Reminder Overlay:** Displays a custom reminder interface on supported webpages.
- **Desktop Notifications:** Provides an alternative reminder when a webpage cannot be used.
- **Done and Skip:** Record your response to webpage reminders.
- **Automatic Break Recovery:** Recovers reminders that remain unanswered beyond the configured timeout.
- **Dashboard:** View completed activities, skipped activities, completion rate, work time, and recent history.
- **Customizable Settings:** Configure reminder intervals, enable or disable activities, and control desktop notifications.

## 📸 Screenshots

### 1. Wellness Reminder Overlay

![DigiWellness Overlay](docs/screenshots/DigiWellness_Overlay.png)

### 2. Dashboard

![DigiWellness Dashboard1](docs/screenshots/DigiWellnessDashboard.png)
![DigiWellness Dashboard2](docs/screenshots/DigiWellnessDashboard2.png)
![DigiWellness DesktopNotification](docs/screenshots/DigiWellness_DesktopNotification.png)

## 🚀 Installation

DigiWellness can be installed manually using the GitHub ZIP download. No separate installer is required.

### Step 1: Download the repository

1. Open the DigiWellness GitHub repository.
2. Click the green **Code** button.
3. Select **Download ZIP**.
4. Save the ZIP file to your computer.

### Step 2: Extract the ZIP

1. Locate the downloaded ZIP file.
2. Right-click and select **Extract All**.
3. Extract the folder to a convenient location.

Keep the extracted folder intact. Do not move or delete individual extension files.

### Step 3: Open browser extensions

For Brave:

1. Open Brave.
2. Navigate to `brave://extensions`.
3. Enable **Developer mode** using the toggle in the top-right corner.

For Google Chrome:

1. Open Chrome.
2. Navigate to `chrome://extensions`.
3. Enable **Developer mode**.

### Step 4: Load DigiWellness

1. Click **Load unpacked**.
2. Select the extracted `DigiWellness` project folder (the folder containing `manifest.json`).
3. DigiWellness should now appear in your installed extensions.

### Step 5: Open the dashboard

1. Open the DigiWellness extension card.
2. Click **Extension options**, or open its options page from the browser's extension management interface.
3. Configure your reminder interval and preferred wellness activities.

**Installation complete!** DigiWellness will now run in the background while the browser is open.

## ⚙️ Configuration

The dashboard provides the following settings:

| Setting | Description |
|---|---|
| Reminder interval | Configure the active usage interval before a reminder is triggered. |
| Eye exercises | Enable or disable eye reminders. |
| Hydration | Enable or disable water reminders. |
| Movement | Enable or disable movement reminders. |
| Desktop notifications | Enable or disable desktop notification fallback. |

The default reminder interval is 30 minutes.

## 🏗️ Project Structure

```text
DigiWellness/
│
├── manifest.json
├── Readme.md
├── dashboard.html
├── dashboard.css
├── dashboard.js
│
├── assets/
│   └── icon.png
│
├── background/
│   └── service-worker.js
│
├── content/
    └── content.js
```

## 🧰 Technologies Used

- JavaScript
- HTML5
- CSS3
- Chrome Extensions API (Manifest V3)
- Chrome Storage API
- Chrome Alarms API
- Chrome Idle API
- Chrome Notifications API
- Chrome Scripting API

## 🔐 Browser Permissions

DigiWellness requests the following permissions:

| Permission | Purpose |
|---|---|
| `alarms` | Schedule periodic background checks. |
| `idle` | Detect active, idle, and locked computer states. |
| `storage` | Store settings, scheduler state, and activity history. |
| `scripting` | Inject reminder functionality into supported webpages. |
| `notifications` | Display desktop wellness reminders. |
| `<all_urls>` host access | Allow reminder overlays on supported websites. |

DigiWellness uses these permissions to deliver its wellness reminder functionality.

## ⚠️ Important Notes

- The extension must remain installed and enabled.
- Browser background functionality depends on the browser running.
- Protected browser pages, such as `brave://` and `chrome://` pages, do not allow normal content-script injection.
- Desktop notifications are used as an alternative when a supported webpage is unavailable.
- Computer idle detection is based on keyboard and mouse inactivity, so passive activities such as watching videos or reading may be classified as idle.
- Desktop notification delivery also depends on browser and operating system notification settings.
- If you move or delete the extracted extension folder, the browser may no longer be able to load the extension.

## 🔮 Future Improvements

- Interactive Done and Skip actions for desktop notifications.
- More wellness activities and personalized routines.
- Enhanced dashboard analytics.
- Daily and weekly wellness goals.
- Improved reminder scheduling and reporting.

## 👩‍💻 Development

To contribute or modify the extension:

1. Clone the repository.
2. Open `brave://extensions`.
3. Enable Developer mode.
4. Load the project folder using **Load unpacked**.
5. Make changes to the source files.
6. Reload the extension to test your changes.

## 📄 License

Add your chosen open-source license here. If you intend to publish the project for public reuse, consider adding an MIT License file.

---

**DigiWellness – Small breaks. Healthier habits. Better productivity. 🌿**