import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { Modules } from "@medusajs/framework/utils"

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const customerId = (req as any).auth_context?.actor_id

  if (!customerId) {
    return res.status(401).json({ message: "Unauthorized" })
  }

  const { amount, currency = "KWD" } = req.body as { amount: number; currency?: string }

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

    const redirectUrl = `${process.env.MOBILE_URL || "http://localhost:8081"}/wallet`
    const webhookUrl = `${process.env.BACKEND_URL || "http://localhost:9000"}/store/webhook/tap`
    
    const chargeResponse = await fetch("https://api.tap.company/v2/charges", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${tapSecretKey}`,
        "Content-Type": "application/json",
        "Accept": "application/json",
      },
      body: JSON.stringify({
        amount,
        currency,
        threeDSecure: true,
        customer_initiated: true,
        save_card: false,
        description: "Wallet deposit",
        reference: {
          transaction: `txn_${Date.now()}`,
          order: `ord_${customerId.substring(0, 8)}_${Date.now()}`
        },
        receipt: {
          email: true,
          sms: false
        },
        customer: {
          first_name: customer.first_name || "Customer",
          last_name: customer.last_name || "User",
          email: customer.email,
          phone: {
            country_code: "965",
            number: customer.phone || "50000000"
          }
        },
        merchant: {
          id: ""
        },
        source: { id: "src_all" },
        redirect: { url: redirectUrl },
        post: { url: webhookUrl },
        metadata: { customer_id: customerId, amount, currency },
      }),
    })

    const charge = await chargeResponse.json()

    if (!chargeResponse.ok) {
      console.error("Tap charge error:", charge)
      return res.status(400).json({ message: "Failed to create charge", error: charge })
    }

    console.log("TAP charge created successfully:", charge.id)
    
    res.json({
      redirect_url: charge.transaction?.url,
    })
  } catch (error: any) {
    console.error("Deposit error:", error)
    res.status(500).json({ message: error.message })
  }
}
