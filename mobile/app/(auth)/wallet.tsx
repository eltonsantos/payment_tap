import { useState, useEffect, useCallback } from "react"
import { View, Text, TouchableOpacity, StyleSheet, Alert, TextInput, Modal, RefreshControl, ScrollView, Platform } from "react-native"
import * as WebBrowser from "expo-web-browser"
import { router } from "expo-router"
import { useAuth } from "@/contexts/AuthContext"
import { medusaClient } from "@/lib/medusa"

type LedgerItem = {
  id: string
  amount: number
  currency: string
  status: "pending" | "approved" | "rejected"
  created_at: string
}

type WalletData = {
  balance: number
  pending_count: number
  pending_amount: number
}

export default function Wallet() {
  const { token, logout } = useAuth()
  const [wallet, setWallet] = useState<WalletData | null>(null)
  const [ledgers, setLedgers] = useState<LedgerItem[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [depositModal, setDepositModal] = useState(false)
  const [amount, setAmount] = useState("")
  const [depositing, setDepositing] = useState(false)

  const fetchWallet = useCallback(async () => {
    if (!token) return
    try {
      const data = await medusaClient.wallet.get(token)
      console.log("Wallet data:", JSON.stringify(data, null, 2))
      setWallet(data.wallet)
      setLedgers(data.ledgers || [])
    } catch (e) {
      console.error("Fetch wallet error:", e)
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [token])

  useEffect(() => {
    fetchWallet()
  }, [fetchWallet])

  const onRefresh = () => {
    setRefreshing(true)
    fetchWallet()
  }

  const handleDeposit = async () => {
    const value = parseFloat(amount)
    if (!value || value <= 0) {
      Alert.alert("Error", "Enter a valid amount")
      return
    }

    setDepositing(true)
    try {
      const result = await medusaClient.wallet.deposit(value, token!)
      if (result.redirect_url) {
        setDepositModal(false)
        setAmount("")
        await WebBrowser.openBrowserAsync(result.redirect_url)
        fetchWallet()
      } else {
        Alert.alert("Error", result.message || "Failed to create deposit")
      }
    } catch (e: any) {
      Alert.alert("Error", e.message)
    } finally {
      setDepositing(false)
    }
  }

  const handleLogout = async () => {
    if (Platform.OS === "web") {
      if (window.confirm("Are you sure you want to logout?")) {
        await logout()
        router.replace("/login")
      }
    } else {
      Alert.alert("Logout", "Are you sure?", [
        { text: "Cancel", style: "cancel" },
        { 
          text: "Logout", 
          style: "destructive", 
          onPress: async () => {
            await logout()
            router.replace("/login")
          }
        },
      ])
    }
  }

  const pendingLedgers = ledgers.filter(l => l.status === "pending")
  const approvedLedgers = ledgers.filter(l => l.status === "approved")

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr)
    return date.toLocaleDateString("en-US", { 
      month: "short", 
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    })
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>My Wallet</Text>
        <TouchableOpacity onPress={handleLogout}>
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#6366f1" />}
      >
        <View style={styles.balanceCard}>
          <Text style={styles.balanceLabel}>Available Balance</Text>
          <Text style={styles.balanceAmount}>
            ${loading ? "..." : (wallet?.balance || 0).toFixed(2)}
          </Text>
        </View>

        {pendingLedgers.length > 0 && (
          <View style={styles.pendingSection}>
            <Text style={styles.pendingSectionTitle}>
              You have {pendingLedgers.length} pending transaction{pendingLedgers.length > 1 ? "s" : ""}
            </Text>
            {pendingLedgers.map((ledger) => (
              <View key={ledger.id} style={styles.pendingItem}>
                <View style={styles.pendingItemLeft}>
                  <Text style={styles.pendingItemAmount}>
                    ${Number(ledger.amount).toFixed(2)} {ledger.currency}
                  </Text>
                  <Text style={styles.pendingItemDate}>
                    {formatDate(ledger.created_at)}
                  </Text>
                </View>
                <View style={styles.pendingBadge}>
                  <Text style={styles.pendingBadgeText}>Pending</Text>
                </View>
              </View>
            ))}
          </View>
        )}

        <TouchableOpacity style={styles.depositButton} onPress={() => setDepositModal(true)}>
          <Text style={styles.depositButtonText}>Deposit</Text>
        </TouchableOpacity>

        {approvedLedgers.length > 0 && (
          <View style={styles.historySection}>
            <Text style={styles.sectionTitle}>Transaction History</Text>
            {approvedLedgers.map((ledger) => (
              <View key={ledger.id} style={styles.historyItem}>
                <View style={styles.historyItemLeft}>
                  <Text style={styles.historyItemAmount}>
                    +${Number(ledger.amount).toFixed(2)} {ledger.currency}
                  </Text>
                  <Text style={styles.historyItemDate}>
                    {formatDate(ledger.created_at)}
                  </Text>
                </View>
                <View style={styles.approvedBadge}>
                  <Text style={styles.approvedBadgeText}>Approved</Text>
                </View>
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      <Modal visible={depositModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Deposit Funds</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="Enter amount"
              placeholderTextColor="#64748b"
              value={amount}
              onChangeText={setAmount}
              keyboardType="decimal-pad"
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.modalCancelButton}
                onPress={() => { setDepositModal(false); setAmount("") }}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalConfirmButton, depositing && styles.buttonDisabled]}
                onPress={handleDeposit}
                disabled={depositing}
              >
                <Text style={styles.modalConfirmText}>
                  {depositing ? "Processing..." : "Continue"}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0f172a",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 20,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#f8fafc",
  },
  logoutText: {
    color: "#ef4444",
    fontSize: 14,
    fontWeight: "600",
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  balanceCard: {
    backgroundColor: "#6366f1",
    borderRadius: 20,
    padding: 32,
    alignItems: "center",
    marginBottom: 20,
  },
  balanceLabel: {
    color: "#c7d2fe",
    fontSize: 14,
    marginBottom: 8,
  },
  balanceAmount: {
    color: "#fff",
    fontSize: 48,
    fontWeight: "bold",
  },
  sectionTitle: {
    color: "#f8fafc",
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 12,
  },
  pendingSectionTitle: {
    color: "#78350f",
    fontSize: 16,
    fontWeight: "bold",
    marginBottom: 12,
  },
  pendingSection: {
    backgroundColor: "#fbbf24",
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
  },
  pendingItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#fef3c7",
    borderRadius: 12,
    padding: 12,
    marginTop: 8,
  },
  pendingItemLeft: {
    flex: 1,
  },
  pendingItemAmount: {
    color: "#78350f",
    fontSize: 18,
    fontWeight: "bold",
  },
  pendingItemDate: {
    color: "#92400e",
    fontSize: 12,
    marginTop: 2,
  },
  pendingBadge: {
    backgroundColor: "#f59e0b",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  pendingBadgeText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "600",
  },
  depositButton: {
    backgroundColor: "#22c55e",
    borderRadius: 16,
    padding: 20,
    alignItems: "center",
    marginBottom: 20,
  },
  depositButtonText: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "bold",
  },
  historySection: {
    marginTop: 10,
  },
  historyItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#1e293b",
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
  },
  historyItemLeft: {
    flex: 1,
  },
  historyItemAmount: {
    color: "#22c55e",
    fontSize: 18,
    fontWeight: "bold",
  },
  historyItemDate: {
    color: "#64748b",
    fontSize: 12,
    marginTop: 2,
  },
  approvedBadge: {
    backgroundColor: "#22c55e",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  approvedBadgeText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "600",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.7)",
    justifyContent: "flex-end",
  },
  modalContent: {
    backgroundColor: "#1e293b",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
  },
  modalTitle: {
    color: "#f8fafc",
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 20,
  },
  modalInput: {
    backgroundColor: "#334155",
    borderRadius: 12,
    padding: 16,
    color: "#f8fafc",
    fontSize: 18,
    marginBottom: 20,
  },
  modalButtons: {
    flexDirection: "row",
    gap: 12,
  },
  modalCancelButton: {
    flex: 1,
    backgroundColor: "#475569",
    borderRadius: 12,
    padding: 16,
    alignItems: "center",
  },
  modalCancelText: {
    color: "#f8fafc",
    fontSize: 16,
    fontWeight: "600",
  },
  modalConfirmButton: {
    flex: 1,
    backgroundColor: "#22c55e",
    borderRadius: 12,
    padding: 16,
    alignItems: "center",
  },
  modalConfirmText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
  buttonDisabled: {
    opacity: 0.6,
  },
})
