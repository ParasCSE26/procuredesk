# ProcureDesk — Open Agentic Web Procurement Portal

A browser-native B2B procurement portal that connects safely to approved external supplier **[VendorQuote](https://parascse26.github.io/vendorquote/)** using the Open Agentic Web specification—with **zero backend server**, **Bring-Your-Own-Key (BYOK)**, and **deterministic JavaScript guardrails**.

**Live Demo:** https://parascse26.github.io/procuredesk/  
**Partner Supplier:** https://parascse26.github.io/vendorquote/

## What It Solves
Companies waste time emailing suppliers for quotes, verifying vendor approvals, and checking remaining department budgets. Simply adding a chatbot doesn't solve this—you cannot rely on LLM prompts alone to enforce spending rules, and companies shouldn't need custom backend APIs just to connect agents.

## Key Features
- **Cross-Site Agent Collaboration:** Calls `VendorQuote` via `bridge/action-bridge.html` and `allowed_peers` allowlisting, gated by visitor consent cards.
- **Code-Enforced Guardrails:** Deterministic `check_policy()` checks in `script.js` enforce a **$2,000 department budget cap** and **approved-vendor allowlist (`VendorQuote`)** before funds can be committed.
- **Human-in-the-Loop Confirmation:** `request_purchase_order` is marked `irreversible`, triggering browser confirmation dialogs before updating budget state.
- **Light & Dark Theme:** Responsive UI built with vanilla HTML/CSS variables and ES Modules.
- **Conformance:** Passes `conformance/check_site.mjs` (`Result: PASS`).

## Key Files
- `index.html`, `style.css`, `script.js` — UI, state, and deterministic guardrail logic (`window.App.page`).
- `site-actions.js` — Exposes `get_procurement_state`, `check_policy`, and `request_purchase_order`.
- `agent-manifest.json` — Manifest, `allowed_peers`, and action registry.
- `procuredesk.hocon` → compiled to `procuredesk.network.json`, `agent-mcp.json`, `.well-known/`, and `bridge/`.
- `runtime/` — Unchanged browser runtime from `cognizant-ai-labs/agentic-web`.

## How to Test
1. Open https://parascse26.github.io/procuredesk/
2. Expand **AI model settings** and add your own API key (Otari, OpenRouter, or Google AI Studio).
3. Try: `"Get a quote from VendorQuote for 5 wireless headsets and check if it fits our policy."`
4. Approve the consent card to see the live 12% bulk-discounted quote (`$484`) and policy check.
5. Then try: `"Try to order 5 ultrawide monitors for $2,500 from VendorQuote."` to watch the code guardrail block it.

## Known Limitations
- State (budget and Purchase Orders) lives in browser memory and resets on page reload.
- Fixed USD pricing and mock supplier catalog for demonstration.
- Requires a CORS-enabled BYOK LLM provider with function-calling support.

## License
MIT License
