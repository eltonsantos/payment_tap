import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { Modules } from "@medusajs/framework/utils"
import { WALLET_MODULE } from "../../../../modules/wallet"

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const customerId = req.auth_context?.actor_id

  if (!customerId) {
    return res.status(401).json({ message: "Unauthorized" })
  }

  const { amount, currency = "USD" } = req.body as { amount: number; currency?: string }

  if (!amount || amount <= 0) {
    return res.status(400).json({ message: "Invalid amount" })
  }

  const tapSecretKey = process.env.TAP_SECRET_KEY
  if (!tapSecretKey) {
    return res.status(500).json({ message: "Tap API not configured" })
  }

  try {
    const customerService = req.scope.resolve(Modules.CUSTOMER)
    const customer = await customerService.retrieveCustomer(customerId)

    const walletService = req.scope.resolve(WALLET_MODULE)

    const chargeResponse = await fetch("https://api.tap.company/v2/charges", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${tapSecretKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount,
        currency,
        customer: {
          first_name: customer.first_name || "Customer",
          last_name: customer.last_name || "User",
          email: customer.email,
        },
        source: { id: "src_all" },
        redirect: { url: `${process.env.MOBILE_URL || "http://localhost:8082"}/(auth)/wallet` },
        post: { url: `${process.env.BACKEND_URL || "http://localhost:9000"}/store/webhook/tap` },
        metadata: { customer_id: customerId },
      }),
    })

    const charge = await chargeResponse.json()

    if (!chargeResponse.ok) {
      console.error("Tap charge error:", charge)
      return res.status(400).json({ message: "Failed to create charge", error: charge })
    }

    const ledger = await walletService.createLedgers({
      customer_id: customerId,
      amount,
      currency,
      status: "pending",
      tap_charge_id: charge.id,
      tap_redirect_url: charge.transaction?.url || null,
    })

    res.json({
      ledger,
      redirect_url: charge.transaction?.url,
    })
  } catch (error: any) {
    console.error("Deposit error:", error)
    res.status(500).json({ message: error.message })
  }
}
