const POLICY = {
  budgetLimit: 2000,
  approvedVendors: ["VendorQuote"]
};

const state = {
  spent: 0,
  purchaseOrders: [],
  logs: [],
  pendingPO: null
};

function addLog(message, type = "info") {
  const time = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
  state.logs.unshift({ text: `[${time}] ${message}`, type });
  renderLogs();
}

function showBanner(message, type) {
  const el = document.getElementById("guardrailBanner");
  el.textContent = message;
  el.className = `banner ${type}`;
}

function getProcurementState() {
  return {
    budgetLimit: POLICY.budgetLimit,
    spent: state.spent,
    remainingBudget: Math.round((POLICY.budgetLimit - state.spent) * 100) / 100,
    approvedVendors: POLICY.approvedVendors,
    purchaseOrdersCount: state.purchaseOrders.length,
    purchaseOrders: state.purchaseOrders
  };
}

// Deterministic code-enforced guardrail (cannot be bypassed by prompt injection)
function checkPolicy(vendor, item, quantity, amount) {
  const cleanVendor = String(vendor || "").trim();
  const cleanAmount = Number(amount);
  const cleanQty = Number(quantity);

  if (!POLICY.approvedVendors.some(v => v.toLowerCase() === cleanVendor.toLowerCase())) {
    return {
      allowed: false,
      reason: `BLOCKED by policy: '${cleanVendor}' is not an approved vendor. Allowed: ${POLICY.approvedVendors.join(", ")}.`
    };
  }

  if (!Number.isInteger(cleanQty) || cleanQty <= 0) {
    return { allowed: false, reason: "BLOCKED: Quantity must be a positive whole number." };
  }

  if (!Number.isFinite(cleanAmount) || cleanAmount <= 0) {
    return { allowed: false, reason: "BLOCKED: Amount must be greater than $0." };
  }

  const remaining = Math.round((POLICY.budgetLimit - state.spent) * 100) / 100;
  if (cleanAmount > remaining) {
    return {
      allowed: false,
      reason: `BLOCKED by budget guardrail: $${cleanAmount} exceeds remaining budget ($${remaining}).`
    };
  }

  return { allowed: true };
}

function requestPurchaseOrder(vendor, item, quantity, amount) {
  const check = checkPolicy(vendor, item, quantity, amount);
  if (!check.allowed) {
    addLog(check.reason, "blocked");
    showBanner(check.reason, "blocked");
    return { ok: false, blocked: true, reason: check.reason };
  }

  state.pendingPO = {
    vendor: String(vendor).trim(),
    item: String(item).trim(),
    quantity: Number(quantity),
    amount: Math.round(Number(amount) * 100) / 100
  };

  const remainingAfter = Math.round((POLICY.budgetLimit - state.spent - state.pendingPO.amount) * 100) / 100;
  document.getElementById("modalDetails").innerHTML = `
    <div><strong>Supplier:</strong> ${state.pendingPO.vendor} (Approved)</div>
    <div><strong>Item:</strong> ${state.pendingPO.quantity}x ${state.pendingPO.item}</div>
    <div><strong>Total:</strong> $${state.pendingPO.amount}</div>
    <div><strong>Budget after PO:</strong> $${remainingAfter} remaining</div>
  `;
  document.getElementById("confirmModal").classList.remove("hidden");
  addLog(`PENDING APPROVAL: ${state.pendingPO.quantity}x ${state.pendingPO.item} ($${state.pendingPO.amount}) from ${state.pendingPO.vendor}`);
  return { ok: true, status: "AWAITING_HUMAN_CONFIRMATION", pending: state.pendingPO };
}

function finalizePendingPO() {
  if (!state.pendingPO) return;
  const po = {
    poId: `PO-${2000 + state.purchaseOrders.length + 1}`,
    ...state.pendingPO,
    status: "APPROVED",
    approvedAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
  };

  state.spent = Math.round((state.spent + po.amount) * 100) / 100;
  state.purchaseOrders.unshift(po);
  state.pendingPO = null;

  document.getElementById("confirmModal").classList.add("hidden");
  addLog(`APPROVED ${po.poId}: ${po.quantity}x ${po.item} = $${po.amount}`);
  showBanner(`Approved ${po.poId} — $${po.amount} committed to ${po.vendor}.`, "approved");
  renderAll();
}

function rejectPendingPO() {
  if (!state.pendingPO) return;
  addLog(`REJECTED by human: ${state.pendingPO.quantity}x ${state.pendingPO.item} ($${state.pendingPO.amount})`, "blocked");
  showBanner("Purchase order rejected by human reviewer. No funds committed.", "blocked");
  state.pendingPO = null;
  document.getElementById("confirmModal").classList.add("hidden");
}

function simulateOverBudget() {
  document.getElementById("vendorInput").value = "VendorQuote";
  document.getElementById("itemInput").value = '34" Ultrawide Docking Monitor';
  document.getElementById("qtyInput").value = 5;
  document.getElementById("amountInput").value = 2500;
  requestPurchaseOrder("VendorQuote", '34" Ultrawide Docking Monitor', 5, 2500);
}

function simulateBadVendor() {
  document.getElementById("vendorInput").value = "SketchyDeals";
  document.getElementById("itemInput").value = "Unverified Monitor";
  document.getElementById("qtyInput").value = 2;
  document.getElementById("amountInput").value = 300;
  requestPurchaseOrder("SketchyDeals", "Unverified Monitor", 2, 300);
}

function renderBudget() {
  const remaining = Math.round((POLICY.budgetLimit - state.spent) * 100) / 100;
  const pct = Math.min(100, Math.round((state.spent / POLICY.budgetLimit) * 100));
  document.getElementById("remainingBudget").textContent = `$${remaining}`;
  document.getElementById("spentBudget").textContent = `$${state.spent}`;
  document.getElementById("totalBudget").textContent = `$${POLICY.budgetLimit}`;
  document.getElementById("budgetBar").style.width = `${pct}%`;
}

function renderPOs() {
  const list = document.getElementById("poList");
  document.getElementById("poCount").textContent = state.purchaseOrders.length;
  if (state.purchaseOrders.length === 0) {
    list.innerHTML = `
      <div class="empty-state">
        <span class="empty-icon">📋</span>
        <p>No purchase orders issued yet.<br/>Submit a request above or let the agent pull a quote from <strong>VendorQuote</strong>.</p>
      </div>`;
    return;
  }
  list.innerHTML = state.purchaseOrders.map(po => `
    <div class="po-card">
      <div>
        <strong>${po.poId} — ${po.item}</strong>
        <div class="po-meta">${po.quantity} units • ${po.vendor} • $${po.amount} • Approved at ${po.approvedAt}</div>
      </div>
      <span class="po-status approved">${po.status}</span>
    </div>
  `).join("");
}

function renderLogs() {
  const ul = document.getElementById("activityLog");
  ul.innerHTML = state.logs.map(l => `<li class="${l.type === "blocked" ? "blocked" : ""}">${l.text}</li>`).join("");
}

function renderAll() {
  renderBudget();
  renderPOs();
  renderLogs();
}

document.getElementById("poForm").addEventListener("submit", (e) => {
  e.preventDefault();
  requestPurchaseOrder(
    document.getElementById("vendorInput").value,
    document.getElementById("itemInput").value,
    document.getElementById("qtyInput").value,
    document.getElementById("amountInput").value
  );
});

document.getElementById("confirmPoBtn").addEventListener("click", finalizePendingPO);
document.getElementById("cancelPoBtn").addEventListener("click", rejectPendingPO);

// Dark/Light theme toggle (saved in browser)
(function initTheme() {
  const saved = localStorage.getItem("theme") || "light";
  document.documentElement.setAttribute("data-theme", saved);
  const btn = document.getElementById("themeToggle");
  if (!btn) return;
  const updateLabel = (t) => {
    btn.textContent = t === "dark" ? "☀️ Light" : "🌙 Dark";
  };
  updateLabel(saved);
  btn.addEventListener("click", () => {
    const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    localStorage.setItem("theme", next);
    updateLabel(next);
  });
})();

export const App = {
  page: {
    get_procurement_state: getProcurementState,
    check_policy: checkPolicy,
    request_purchase_order: requestPurchaseOrder
  }
};
window.App = App;
window.simulateOverBudget = simulateOverBudget;
window.simulateBadVendor = simulateBadVendor;

renderAll();
addLog("ProcureDesk initialized — code-enforced guardrails active.");