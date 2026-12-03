# 15th Bn Command Dashboard

**15bn-command-app** is a comprehensive, offline-first Electron desktop application designed for the 15th Battalion, Brigade of the Guards. It serves as a central hub for managing vehicle fleet operations, driver training, equipment maintenance, and administrative tracking.

## 🚀 Features

- **Fleet Register:** Track all vehicles, including their status (ON ROAD / OFF ROAD), BA numbers, and specific company assignments (Coy).
- **Driver Management:** Keep records of drivers and the vehicle types they are qualified on.
- **Maintenance & Daily Parade:** 
  - Log daily maintenance roll calls with specific remarks.
  - Dedicated Maintenance Logs module for recording long-term maintenance events.
  - CEME logs for comprehensive maintenance tracking.
- **Training & Modifications:** Monitor driver cadre training (Driving Cadre, Floatation, Field Firing) and vehicle-specific modifications.
- **Equipment & Launchers:** Manage NGE (New Generation Equipment) quantities and Launcher statuses.
- **Dynamic Columns:** Customize data tracking by adding dynamic columns to specific modules on the fly.
- **Offline & Local Network Capability:** Built with an embedded SQLite database (`unit_command_final_v2.db`), allowing it to run completely offline or on a secure local area network (LAN).

## 🛠️ Tech Stack

- **Frontend:** HTML5, Vanilla JavaScript, TailwindCSS (Custom styled for a premium military aesthetic).
- **Backend:** Node.js, Express.js.
- **Database:** SQLite3 for lightweight, robust local data storage.
- **Packaging:** Electron framework bundled via Electron-Builder.

## ⚙️ Installation & Usage

1. **Install Dependencies:**
   ```bash
   npm install
   ```

2. **Run Locally (Development):**
   ```bash
   npm start
   ```

3. **Build / Package (Production Installer):**
   ```bash
   npm run dist
   ```
   This will generate a `.exe` setup file in the `dist/` directory.

## 🌐 Using More Than One PC
Client PCs must enter the server's IP address and its access key. Both are in **Settings**; the key is shown on the server PC. Traffic is not encrypted, so use a trusted network only.

## 🗄️ Database
The application utilizes SQLite. The schema automatically initializes and migrates upon startup, ensuring seamless upgrades without data loss. 

## 🛡️ License
ISC
