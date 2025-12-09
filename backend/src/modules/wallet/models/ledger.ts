import { model } from "@medusajs/framework/utils"

export const Ledger = model.define("ledger", {
  id: model.id().primaryKey(),
  customer_id: model.text(),
  amount: model.bigNumber(),
  currency: model.text().default("USD"),
  status: model.enum(["pending", "approved", "rejected"]).default("pending"),
  tap_charge_id: model.text().nullable(),
  tap_redirect_url: model.text().nullable(),
})

