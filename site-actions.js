import { App } from "./script.js";

class SiteActions {
  static registerActions(actions) {
    actions.register(SiteActions.getProcurementStateAction());
    actions.register(SiteActions.checkPolicyAction());
    actions.register(SiteActions.requestPOAction());
  }

  static getProcurementStateAction() {
    return {
      name: "get_procurement_state",
      description: "Read the department budget limit, amount spent, remaining budget, approved vendor list, and issued Purchase Orders. Always call this before checking policy or proposing a Purchase Order.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false
      },
      execute: () => App.page.get_procurement_state()
    };
  }

  static checkPolicyAction() {
    return {
      name: "check_policy",
      description: "Run deterministic JavaScript policy checks (approved vendor allowlist + hard remaining budget limit) without committing funds or opening a confirmation dialog.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["vendor", "item", "quantity", "amount"],
        properties: {
          vendor: { type: "string", minLength: 1, description: "Supplier name (e.g. VendorQuote)." },
          item: { type: "string", minLength: 1, description: "Item name or description." },
          quantity: { type: "integer", minimum: 1, description: "Quantity of units." },
          amount: { type: "number", minimum: 0.01, description: "Total quote amount in USD." }
        }
      },
      execute: (args) => App.page.check_policy(args.vendor, args.item, args.quantity, args.amount)
    };
  }

  static requestPOAction() {
    return {
      name: "request_purchase_order",
      description: "Propose a Purchase Order after verifying the quote and checking policy. Marked irreversible so the browser asks the human visitor to confirm before any funds are committed. Hard JS guardrails still block over-budget or unapproved-vendor requests.",
      effect: "irreversible",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["vendor", "item", "quantity", "amount"],
        properties: {
          vendor: { type: "string", minLength: 1, description: "Supplier name." },
          item: { type: "string", minLength: 1, description: "Item description." },
          quantity: { type: "integer", minimum: 1, description: "Quantity of units." },
          amount: { type: "number", minimum: 0.01, description: "Total quote amount in USD." }
        }
      },
      execute: (args) => App.page.request_purchase_order(args.vendor, args.item, args.quantity, args.amount)
    };
  }
}

export const registerActions = SiteActions.registerActions;