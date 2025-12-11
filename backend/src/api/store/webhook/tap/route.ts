import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { WALLET_MODULE } from "../../../../modules/wallet"

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const walletService = req.scope.resolve(WALLET_MODULE)
  const payload = req.body as any

  console.log("TAP Webhook received:", JSON.stringify(payload, null, 2))

  const chargeId = payload?.id
  const status = payload?.status
  const metadata = payload?.metadata || {}
  const amount = payload?.amount || metadata?.amount
  const currency = payload?.currency || metadata?.currency || "KWD"
  const customerId = metadata?.customer_id

  if (!chargeId) {
    return res.status(400).json({ message: "Invalid webhook payload" })
  }

  // Only create ledger and add to wallet when payment is CAPTURED
  if (status === "CAPTURED") {
    if (!customerId) {
      console.error("No customer_id in metadata for charge:", chargeId)
      return res.status(400).json({ message: "No customer_id in metadata" })
    }

    // Check if ledger already exists for this charge (avoid duplicates)
    const existingLedgers = await walletService.listLedgers({ tap_charge_id: chargeId })
    if (existingLedgers.length > 0) {
      console.log(`Ledger already exists for charge ${chargeId}, skipping`)
      return res.json({ received: true, message: "Already processed" })
    }

    // Create ledger as approved and add to wallet
    const ledger = await walletService.createLedgers({
      customer_id: customerId,
      amount: Number(amount),
      currency,
      status: "approved",
      tap_charge_id: chargeId,
    })

    // Add balance to wallet
    const wallet = await walletService.getOrCreateWallet(customerId)
    const currentBalance = Number(wallet.balance) || 0
    const newBalance = currentBalance + Number(amount)
    await walletService.updateWallets([{ id: wallet.id, balance: newBalance }])

    console.log(`Payment CAPTURED! Ledger ${ledger.id} created and approved. Balance updated: ${currentBalance} -> ${newBalance}`)
  } else {
    console.log(`TAP webhook status: ${status} for charge ${chargeId} - no action taken`)
  }

  res.json({ received: true })
}

