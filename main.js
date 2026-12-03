// ================================
// Electron & Node Imports
// ================================
const { app, BrowserWindow, ipcMain, dialog } = require("electron");
const fs = require("fs");
const crypto = require("crypto");
const AdmZip = require("adm-zip");
const path = require("path");

// ================================
// IPC Handlers
// ================================
ipcMain.handle("load-html", async (event, filename) => {
  try {
    const filePath = path.join(__dirname, "ui", filename);
    return fs.readFileSync(filePath, "utf8");
  } catch (err) {
    console.error("Failed to load HTML:", err);
    return "";
  }
});

ipcMain.handle("save-config", async (event, config) => {
  try {
    const mode = config.mode === "client" ? "client" : "server";
    const next = { ...loadConfig(), mode, serverIp: config.serverIp };
    if (mode === "client") next.clientKey = config.clientKey;
    saveConfig(next);
    app.relaunch();
    app.quit();
    return true;
  } catch (err) {
    console.error("Failed to save config:", err);
    return false;
  }
});

ipcMain.handle("load-config", async () => loadConfig());

ipcMain.handle("log-error", async (event, msg) => {
  fs.appendFileSync(path.join(app.getPath("userData"), "ui_log.txt"), msg + '\n');
});

ipcMain.handle("export-backup", async (event) => {
  if (runningMode !== "server") return { success: false, msg: SERVER_ONLY };
  const { canceled, filePath } = await dialog.showSaveDialog({
    defaultPath: "15th-bn-backup.zip",
    filters: [{ name: "Zip Archives", extensions: ["zip"] }]
  });
  if (canceled || !filePath) return { success: false, msg: "Canceled" };
  
  try {
    const zip = new AdmZip();
    zip.addLocalFile(path.join(app.getPath("userData"), "unit_command_final_v2.db"));
    
    const uploadsDir = path.join(app.getPath("userData"), "uploads");
    if (fs.existsSync(uploadsDir)) {
      zip.addLocalFolder(uploadsDir, "uploads");
    }
    
    zip.writeZip(filePath);
    return { success: true };
  } catch (e) {
    return { success: false, msg: e.message };
  }
});

ipcMain.handle("import-backup", async (event) => {
  if (runningMode !== "server") return { success: false, msg: SERVER_ONLY };
  const { canceled, filePaths } = await dialog.showOpenDialog({
    properties: ["openFile"],
    filters: [{ name: "Zip Archives", extensions: ["zip"] }]
  });
  if (canceled || filePaths.length === 0) return { success: false, msg: "Canceled" };
  
  try {
    await restoreBackup(filePaths[0]);
    app.relaunch();
    app.exit(0);
    return { success: true };
  } catch (e) {
    return { success: false, msg: e.message };
  }
});

// ================================
// Server & DB Imports
// ================================
const { initDB, getDB, checkBackupFile } = require("./server/db");
const { startServer } = require("./server/server");

let runningMode = null;
const SERVER_ONLY = "Backup and restore only work on the server PC.";
const DB_NAME = "unit_command_final_v2.db";

// Checks the backup fully before touching any live data
async function restoreBackup(zipPath) {
  const dataDir = app.getPath("userData");
  const livePath = path.join(dataDir, DB_NAME);
  const tempDir = fs.mkdtempSync(path.join(app.getPath("temp"), "bn-restore-"));

  try {
    const zip = new AdmZip(zipPath);
    const dbEntry = zip.getEntry(DB_NAME);
    if (!dbEntry) throw new Error("This ZIP is not a backup from this app.");
    const tempDb = path.join(tempDir, DB_NAME);
    fs.writeFileSync(tempDb, dbEntry.getData());
    await checkBackupFile(tempDb);

    // Read every upload now, so a damaged ZIP fails before anything is replaced
    const uploads = zip
      .getEntries()
      .filter((e) => !e.isDirectory && e.entryName.startsWith("uploads/"))
      .map((e) => ({ name: path.win32.basename(e.entryName), data: e.getData() }));

    const uploadsDir = path.join(dataDir, "uploads");
    fs.mkdirSync(uploadsDir, { recursive: true });
    for (const file of uploads) {
      fs.writeFileSync(path.join(uploadsDir, file.name), file.data);
    }

    await getDB().close();
    const safetyCopy = path.join(dataDir, "before-restore.db");
    fs.rmSync(safetyCopy, { force: true });
    try {
      fs.copyFileSync(livePath, safetyCopy);
      fs.copyFileSync(tempDb, livePath);
    } catch (err) {
      if (fs.existsSync(safetyCopy)) fs.copyFileSync(safetyCopy, livePath);
      await initDB(); // Keep the app usable
      throw err;
    }
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
}

// ================================
// App Config Helpers
// ================================
const CONFIG_PATH = path.join(app.getPath("userData"), "app-config.json");

function loadConfig() {
  if (!fs.existsSync(CONFIG_PATH)) return null;
  return JSON.parse(fs.readFileSync(CONFIG_PATH, "utf8"));
}

// Returns the key clients need, creating it the first time
function ensureServerKey() {
  const cfg = loadConfig() || {};
  if (!cfg.serverKey) {
    cfg.serverKey = crypto.randomBytes(8).toString("hex");
    saveConfig(cfg);
  }
  return cfg.serverKey;
}

async function startAsServer() {
  runningMode = "server";
  await initDB();
  startServer(ensureServerKey());
  createMainWindow("server");
}

function saveConfig(config) {
  fs.writeFileSync(CONFIG_PATH, JSON.stringify(config, null, 2));
}

// ================================
// Windows
// ================================
let mainWindow = null;

function createMainWindow(mode, serverIp = null) {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    show: false, // Hide initially to prevent flickering
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
    },
  });

  // ✅ FIX 1: Maximize window immediately
  mainWindow.maximize();
  mainWindow.show();

  mainWindow.loadFile(path.join(__dirname, "ui/index.html"));

  // Inject Config when UI is ready
  mainWindow.webContents.on("did-finish-load", () => {
    const apiUrl =
      mode === "server" ? "http://localhost:4999" : `http://${serverIp}:4999`;

    mainWindow.webContents.send("APP_CONFIG", {
      mode,
      serverIp: serverIp || "localhost",
      accessKey: mode === "server" ? ensureServerKey() : loadConfig().clientKey || "",
      apiUrl,
    });
  });

  mainWindow.on("closed", () => {
    mainWindow = null;
  });
}

// ================================
// App Lifecycle
// ================================
app.disableHardwareAcceleration();

app.on("ready", async () => {
  try {
    let cfg = loadConfig();

    // ✅ FIX 2: Auto-Create Config & Start Server if Missing
    // This prevents the "Network Error" on first run
    if (!cfg) {
      console.log("No config found. Auto-initializing as SERVER.");
      cfg = { mode: "server", serverIp: "localhost" };
      saveConfig(cfg);
    }

    if (cfg.mode === "server") {
      await startAsServer();
    } else {
      // Client Mode Logic
      if (!cfg.serverIp) {
        // Fallback to server if config is broken
        cfg = { ...cfg, mode: "server", serverIp: "localhost" };
        saveConfig(cfg);
        await startAsServer();
      } else {
        runningMode = "client";
        createMainWindow("client", cfg.serverIp);
      }
    }
  } catch (err) {
    dialog.showErrorBox(
      "Startup Error",
      err.message || "Unknown error during startup"
    );
  }
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});

app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    // If reactivating on Mac, default to server if logic allows,
    // but usually app.on('ready') handles the main logic.
    // For safety in this prototype, we rely on the ready event.
  }
});
