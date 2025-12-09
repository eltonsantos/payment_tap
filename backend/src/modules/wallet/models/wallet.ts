import { model } from "@medusajs/framework/utils"

export const Wallet = model.define("wallet", {
  id: model.id().primaryKey(),
  customer_id: model.text(),
  balance: model.bigNumber().default(0),
})

