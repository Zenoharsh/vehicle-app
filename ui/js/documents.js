
async function loadDocuments() {
  const docs = await api("/api/documents");
  const tbody = document.getElementById("document-table-body");
  if (!tbody) return;
  tbody.innerHTML = "";

  if (!docs || docs.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" class="text-center py-4 text-gray-500">No documents found.</td></tr>`;
    return;
  }

  docs.forEach((d, i) => {
    tbody.innerHTML += `
      <tr class="hover:bg-gray-50">
        <td class="px-6 py-4 text-gray-500 font-mono">${i + 1}</td>
        <td class="px-6 py-4 font-bold text-army-900">${escapeHtml(d.doc_type)}</td>
        <td class="px-6 py-4">${escapeHtml(d.date)}</td>
        <td class="px-6 py-4">${escapeHtml(d.equipment_name || "—")}</td>
        <td class="px-6 py-4">${escapeHtml(d.remarks || "—")}</td>
        <td class="px-6 py-4 text-right">
          <button onclick="downloadDocument(${d.id})" class="text-army-700 hover:text-army-900 font-bold underline text-sm mr-3">Download</button>
          <button onclick="deleteDocument(${d.id})" class="text-red-600 hover:text-red-800 font-bold text-sm">Delete</button>
        </td>
      </tr>
    `;
  });
}

async function downloadDocument(id) {
  try {
    const res = await apiFetch(`/api/documents/download/${id}`);
    if (!res.ok) throw new Error((await res.json()).error);
    const header = res.headers.get("Content-Disposition") || "";
    const encoded = header.match(/filename\*=UTF-8''([^;]+)/);
    const plain = header.match(/filename="([^"]+)"/);
    const link = document.createElement("a");
    link.href = URL.createObjectURL(await res.blob());
    link.download = encoded ? decodeURIComponent(encoded[1]) : plain ? plain[1] : "document";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 60000);
  } catch (err) {
    showToast("❌ Download failed: " + err.message);
  }
}

async function deleteDocument(id) {
  if (!(await showConfirm("Delete this document and its file? This cannot be undone."))) return;
  const res = await api(`/api/documents/${id}`, { method: "DELETE" });
  if (res && res.success) {
    showToast("✅ Document deleted!");
    loadDocuments();
  } else {
    showToast("❌ Error deleting document");
  }
}

function initDocumentForm() {
  const dForm = document.getElementById("document-form");
  if (dForm) {
    dForm.onsubmit = async (e) => {
      e.preventDefault();
      const fileInput = document.getElementById("doc-file");
      if (!fileInput.files || !fileInput.files[0]) return showToast("Please select a file.");

      const formData = new FormData();
      formData.append("doc_type", document.getElementById("doc-type").value);
      formData.append("date", document.getElementById("doc-date").value);
      formData.append("equipment_name", document.getElementById("doc-equipment").value);
      formData.append("remarks", document.getElementById("doc-remarks").value);
      formData.append("file", fileInput.files[0]);

      try {
        const res = await apiFetch("/api/documents", {
          method: "POST",
          body: formData
        });
        const data = await res.json();
        if (data && data.success) {
          showToast("✅ Document uploaded!");
          closeModal("document-modal");
          loadDocuments();
          e.target.reset();
        } else {
          showToast("❌ Error: " + (data.error || "Unknown"));
        }
      } catch (err) {
        showToast("❌ Error uploading document.");
      }
    };
  }
}
