// ===============================
// 6. NETWORK SETTINGS MODULE
// ===============================
function initSettingsPage() {
  if (!currentAppConfig) return;
  const modeEl = document.getElementById("config-mode");
  const ipEl = document.getElementById("config-ip");

  if (modeEl) modeEl.value = currentAppConfig.mode;
  if (ipEl)
    ipEl.value =
      currentAppConfig.serverIp === "localhost"
        ? ""
        : currentAppConfig.serverIp;
  toggleIPField();
}

function toggleIPField() {
  const mode = document.getElementById("config-mode")?.value;
  const ipInput = document.getElementById("config-ip");
  if (!ipInput) return;

  // The server shows its own key; a client must type in the server's key
  const keyInput = document.getElementById("config-key");
  const keyHelp = document.getElementById("config-key-help");
  if (keyInput && keyHelp) {
    keyInput.readOnly = mode === "server";
    keyInput.value =
      mode === currentAppConfig?.mode ? currentAppConfig.accessKey : "";
    keyHelp.innerText =
      mode === "client"
        ? "Copy this from the Settings page on the server PC."
        : currentAppConfig?.mode === "server"
        ? "Type this key into every client PC."
        : "The key will appear here after restarting as a server.";
  }

  if (mode === "server") {
    ipInput.value = "localhost";
    ipInput.disabled = true;
    ipInput.classList.add("opacity-50", "bg-gray-200");
  } else {
    ipInput.disabled = false;
    ipInput.classList.remove("opacity-50", "bg-gray-200");
    if (ipInput.value === "localhost") ipInput.value = "";
  }
}

async function saveSettings() {
  const mode = document.getElementById("config-mode").value;
  const serverIp =
    document.getElementById("config-ip").value.trim() || "localhost";
  if (mode === "client" && (!serverIp || serverIp === "localhost")) {
    showToast(
      "⚠️ ERROR: Please enter a valid Target Server IP address for Client mode."
    );
    return;
  }
  const clientKey = document.getElementById("config-key").value.trim();
  if (mode === "client" && !clientKey) {
    showToast("❌ Please enter the access key from the server PC.");
    return;
  }
  // The app restarts when this succeeds
  const saved = await window.electronAPI.saveConfig({ mode, serverIp, clientKey });
  if (!saved) showToast("❌ Could not save settings.");
}

async function exportBackup() {
  if (!window.electronAPI.exportBackup) {
    showToast("❌ Backup API not available.", "error");
    return;
  }
  showToast("⏳ Preparing backup... please wait.");
  const res = await window.electronAPI.exportBackup();
  if (res.success) {
    showToast("✅ Backup successfully saved!");
  } else if (res.msg !== "Canceled") {
    showToast("❌ Backup failed: " + res.msg, "error");
  }
}

async function importBackup() {
  if (!window.electronAPI.importBackup) {
    showToast("❌ Restore API not available.", "error");
    return;
  }
  
  if (!(await showConfirm("WARNING: Restoring from a backup will permanently OVERWRITE all current data on this computer. Are you absolutely sure you want to proceed?"))) return;

  showToast("⏳ Restoring data... the app will reboot shortly.");
  const res = await window.electronAPI.importBackup();
  if (!res.success && res.msg !== "Canceled") {
    showToast("❌ Restore failed: " + res.msg, "error");
  }
}

