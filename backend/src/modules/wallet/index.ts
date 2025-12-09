import { Module } from "@medusajs/framework/utils"
import WalletModuleService from "./service"

export const WALLET_MODULE = "walletModuleService"

export default Module(WALLET_MODULE, {
  service: WalletModuleService,
})

