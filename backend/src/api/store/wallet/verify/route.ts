import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { WALLET_MODULE } from "../../../../modules/wallet"

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const customerId = (req as any).auth_context?.actor_id
  if (!customerId) return res.status(401).json({ message: "Unauthorized" })

  const { tap_id } = req.body as { tap_id: string }
  if (!tap_id) return res.status(400).json({ message: "tap_id required" })

  const tapKey = process.env.TAP_SECRET_KEY
  if (!tapKey) return res.status(500).json({ message: "Not configured" })

  try {
    const r = await fetch(`https://api.tap.company/v2/charges/${tap_id}`, {
      headers: { Authorization: `Bearer ${tapKey}`, accept: "application/json" },
    })
    const c = await r.json()
    if (!r.ok) return res.status(400).json({ error: c })

    const ws = req.scope.resolve(WALLET_MODULE)

    if (c.status === "CAPTURED") {
      const ex = await ws.listLedgers({ tap_charge_id: tap_id })
      if (ex.length > 0) return res.json({ success: true })

      await ws.createLedgers({
        customer_id: customerId,
        amount: Number(c.amount),
        currency: c.currency || "KWD",
        status: "approved",
        tap_charge_id: tap_id,
      })

      const w = await ws.getOrCreateWallet(customerId)
      const nb = Number(w.balance) + Number(c.amount)
      await ws.updateWallets([{ id: w.id, balance: nb }])

      return res.json({ success: true, balance: nb })
    }
    return res.json({ success: false, status: c.status })
  } catch (e: any) {
    res.status(500).json({ message: e.message })
  }
}
