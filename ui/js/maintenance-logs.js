// ===============================
// MAINTENANCE LOGS MODULE
// ===============================
async function loadMaintenanceLogs() {
  const logs = await api("/api/maintenance-logs");
  const tbody = document.getElementById("maintenance-logs-table-body");
  if (!tbody) return;
  tbody.innerHTML = "";

  if (!logs || logs.length === 0) {
    tbody.innerHTML = `<tr><td colspan="5" class="text-center py-4 text-gray-500">No maintenance logs found.</td></tr>`;
    return;
  }

  logs.forEach((l, i) => {
    tbody.innerHTML += `
      <tr class="hover:bg-gray-50">
        <td class="px-6 py-4 text-gray-500 font-mono">${i + 1}</td>
        <td class="px-6 py-4 font-mono font-bold text-army-900">${escapeHtml(l.ba_no || "")}</td>
        <td class="px-6 py-4 font-mono">${escapeHtml(l.date || "")}</td>
        <td class="px-6 py-4 text-gray-600 text-sm">${escapeHtml(l.remarks || "—")}</td>
        <td class="px-6 py-4 text-right">
          <button onclick="editMaintenanceLog(event, ${l.id}, ${l.vehicle_id}, \`${escapeHtml(l.date || "")}\`, \`${escapeHtml(l.remarks || "")}\`)" class="text-army-700 hover:text-black font-bold text-sm mr-3">Edit</button>
          <button onclick="deleteMaintenanceLog(event, ${l.id})" class="text-red-600 hover:text-red-800 font-bold text-sm">Delete</button>
        </td>
      </tr>
    `;
  });
}

let editingMaintenanceLogId = null;

async function loadMaintenanceLogsVehicleDropdown() {
  const vehicles = await api("/api/vehicles");
  const select = document.getElementById("ml-vehicle-id");
  if (!select || !vehicles) return;
  select.innerHTML = `<option value="">Select Vehicle (BA No)</option>`;
  vehicles.forEach((v) => {
    select.innerHTML += `<option value="${v.vehicle_id}">${escapeHtml(v.ba_no)} (${escapeHtml(v.coy)})</option>`;
  });
}

window.openAddMaintenanceLogModal = async function() {
  editingMaintenanceLogId = null;
  await loadMaintenanceLogsVehicleDropdown();
  const form = document.getElementById("maintenance-logs-form");
  if(form) form.reset();
  const title = document.querySelector('#maintenance-logs-modal h2, #maintenance-logs-modal h3');
  if (title) title.innerText = 'ADD MAINTENANCE LOG';
  openModal('maintenance-logs-modal');
}

window.editMaintenanceLog = async function(e, id, vehicle_id, date, remarks) {
  if (e) e.stopPropagation();
  editingMaintenanceLogId = id;
  await loadMaintenanceLogsVehicleDropdown();
  document.getElementById("ml-vehicle-id").value = vehicle_id;
  document.getElementById("ml-date").value = date;
  document.getElementById("ml-remarks").value = remarks || "";
  const mTitle = document.querySelector('#maintenance-logs-modal h2, #maintenance-logs-modal h3');
  if (mTitle) mTitle.innerText = 'EDIT MAINTENANCE LOG';
  openModal('maintenance-logs-modal');
}

async function deleteMaintenanceLog(e, id) {
  if (e) e.stopPropagation();
  if (!(await showConfirm(`Delete this maintenance log?`))) return;
  const res = await api('/api/maintenance-logs/' + id, { method: 'DELETE' });
  if (res && res.success) {
    loadMaintenanceLogs();
  } else {
    showToast("❌ Error deleting");
  }
}

function initMaintenanceLogsForm() {
  const mlForm = document.getElementById("maintenance-logs-form");
  if (mlForm) {
    mlForm.onsubmit = async (e) => {
      e.preventDefault();
      const data = {
        vehicle_id: document.getElementById("ml-vehicle-id").value,
        date: document.getElementById("ml-date").value,
        remarks: document.getElementById("ml-remarks").value,
      };
      const url = editingMaintenanceLogId ? `/api/maintenance-logs/${editingMaintenanceLogId}` : "/api/maintenance-logs";
      const method = editingMaintenanceLogId ? "PUT" : "POST";
      const res = await api(url, {
        method: method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (res && res.success) {
        showToast(editingMaintenanceLogId ? "✅ Log updated!" : "✅ Log recorded!");
        closeModal("maintenance-logs-modal");
        loadMaintenanceLogs();
        e.target.reset();
      } else {
        showToast("❌ Error saving log");
      }
    };
  } 
}

window.filterMaintenanceLogs = function() {
  const input = document.getElementById("search-maintenance-logs-ba").value.toLowerCase();
  const rows = document.querySelectorAll("#maintenance-logs-table-body tr");
  
  rows.forEach(row => {
    // BA Number is Column 2
    const baText = row.children[1]?.innerText.toLowerCase() || "";
    if (baText.includes(input)) {
      row.style.display = "";
    } else {
      row.style.display = "none";
    }
  });
}
