import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { WALLET_MODULE } from "../../../../../modules/wallet"

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const walletService = req.scope.resolve(WALLET_MODULE)
  const { id } = req.params

  try {
    const ledger = await walletService.approveLedger(id)
    res.json({ ledger })
  } catch (error: any) {
    res.status(400).json({ message: error.message })
  }
}

