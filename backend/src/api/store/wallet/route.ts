import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { WALLET_MODULE } from "../../../modules/wallet"

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const customerId = req.auth_context?.actor_id

  if (!customerId) {
    return res.status(401).json({ message: "Unauthorized" })
  }

  try {
    const walletService = req.scope.resolve(WALLET_MODULE)
    const wallet = await walletService.getOrCreateWallet(customerId)
    const ledgers = await walletService.getLedgersByCustomer(customerId)
    const pendingLedgers = (ledgers || []).filter((l: any) => l.status === "pending")

    res.json({
      wallet: {
        balance: wallet?.balance || 0,
        pending_count: pendingLedgers.length,
        pending_amount: pendingLedgers.reduce((sum: number, l: any) => sum + Number(l.amount), 0),
      },
      ledgers: ledgers || [],
    })
  } catch (error: any) {
    console.error("Wallet GET error:", error)
    res.status(500).json({ message: error.message })
  }
}
