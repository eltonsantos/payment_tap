import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { WALLET_MODULE } from "../../../../modules/wallet"

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const walletService = req.scope.resolve(WALLET_MODULE)
  const payload = req.body as any

  const chargeId = payload?.id
  const status = payload?.status

  if (!chargeId) {
    return res.status(400).json({ message: "Invalid webhook payload" })
  }

  const ledgers = await walletService.listLedgers({ tap_charge_id: chargeId })
  
  if (ledgers.length === 0) {
    return res.status(404).json({ message: "Ledger not found" })
  }

  const ledger = ledgers[0]

  if (status === "CAPTURED" && ledger.status === "pending") {
    // Payment successful - ledger stays pending for admin approval
    console.log(`Payment captured for ledger ${ledger.id}, awaiting admin approval`)
  } else if (status === "FAILED" || status === "DECLINED") {
    await walletService.updateLedgers({ id: ledger.id, status: "rejected" })
  }

  res.json({ received: true })
}

