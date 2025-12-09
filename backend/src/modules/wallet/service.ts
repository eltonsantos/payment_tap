import { MedusaService } from "@medusajs/framework/utils"
import { Wallet } from "./models/wallet"
import { Ledger } from "./models/ledger"

class WalletModuleService extends MedusaService({
  Wallet,
  Ledger,
}) {
  async getOrCreateWallet(customerId: string) {
    try {
      const existing = await this.listWallets({ customer_id: customerId })
      if (existing && existing.length > 0) {
        return existing[0]
      }
    } catch (e) {
      console.error("Error listing wallets:", e)
    }
    return await this.createWallets({ customer_id: customerId, balance: 0 })
  }

  async getLedgersByCustomer(customerId: string) {
    try {
      return await this.listLedgers({ customer_id: customerId })
    } catch (e) {
      console.error("Error listing ledgers:", e)
      return []
    }
  }

  async getAllLedgers() {
    try {
      return await this.listLedgers({})
    } catch (e) {
      console.error("Error listing all ledgers:", e)
      return []
    }
  }

  async approveLedger(ledgerId: string) {
    console.log("=== APPROVE LEDGER START ===")
    console.log("Ledger ID:", ledgerId)
    
    // Get ledger
    const ledgers = await this.listLedgers({ id: ledgerId })
    const ledger = ledgers?.[0]
    console.log("Found ledger:", ledger)
    
    if (!ledger) {
      throw new Error("Ledger not found")
    }
    if (ledger.status !== "pending") {
      throw new Error("Ledger is not pending")
    }
    
    // Get or create wallet
    const wallet = await this.getOrCreateWallet(ledger.customer_id)
    console.log("Found wallet:", wallet)
    
    const currentBalance = Number(wallet.balance) || 0
    const amount = Number(ledger.amount) || 0
    const newBalance = currentBalance + amount
    console.log("Balance calculation:", { currentBalance, amount, newBalance })
    
    // Update wallet - try different format
    console.log("Updating wallet...")
    const walletUpdateResult = await this.updateWallets(
      [{ id: wallet.id, balance: newBalance }]
    )
    console.log("Wallet update result:", walletUpdateResult)
    
    // Update ledger status - try different format
    console.log("Updating ledger status to approved...")
    const ledgerUpdateResult = await this.updateLedgers(
      [{ id: ledgerId, status: "approved" }]
    )
    console.log("Ledger update result:", ledgerUpdateResult)
    
    // Return updated ledger
    const updated = await this.listLedgers({ id: ledgerId })
    console.log("Updated ledger:", updated?.[0])
    console.log("=== APPROVE LEDGER END ===")
    
    return updated?.[0]
  }

  async rejectLedger(ledgerId: string) {
    console.log("=== REJECT LEDGER START ===")
    console.log("Ledger ID:", ledgerId)
    
    // Get ledger
    const ledgers = await this.listLedgers({ id: ledgerId })
    const ledger = ledgers?.[0]
    
    if (!ledger) {
      throw new Error("Ledger not found")
    }
    if (ledger.status !== "pending") {
      throw new Error("Ledger is not pending")
    }
    
    // Update ledger status
    console.log("Updating ledger status to rejected...")
    const ledgerUpdateResult = await this.updateLedgers(
      [{ id: ledgerId, status: "rejected" }]
    )
    console.log("Ledger update result:", ledgerUpdateResult)
    
    // Return updated ledger
    const updated = await this.listLedgers({ id: ledgerId })
    console.log("Updated ledger:", updated?.[0])
    console.log("=== REJECT LEDGER END ===")
    
    return updated?.[0]
  }
}

export default WalletModuleService
