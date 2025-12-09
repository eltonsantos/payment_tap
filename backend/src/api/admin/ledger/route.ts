import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { WALLET_MODULE } from "../../../modules/wallet"

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  try {
    const walletService = req.scope.resolve(WALLET_MODULE)
    const ledgers = await walletService.getAllLedgers()
    res.json({ ledgers: ledgers || [] })
  } catch (error: any) {
    console.error("Ledger GET error:", error)
    res.status(500).json({ message: error.message, ledgers: [] })
  }
}
