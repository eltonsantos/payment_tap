import { defineRouteConfig } from "@medusajs/admin-sdk"
import { Container, Heading, Table, Badge, Button } from "@medusajs/ui"
import { useEffect, useState } from "react"
import { CurrencyDollar } from "@medusajs/icons"

type Ledger = {
  id: string
  customer_id: string
  amount: number
  currency: string
  status: "pending" | "approved" | "rejected"
  tap_charge_id: string | null
  created_at: string
}

const LedgerPage = () => {
  const [ledgers, setLedgers] = useState<Ledger[]>([])
  const [loading, setLoading] = useState(true)

  const fetchLedgers = async () => {
    setLoading(true)
    const res = await fetch("/admin/ledger", { credentials: "include" })
    const data = await res.json()
    setLedgers(data.ledgers || [])
    setLoading(false)
  }

  useEffect(() => {
    fetchLedgers()
  }, [])

  const handleApprove = async (id: string) => {
    await fetch(`/admin/ledger/${id}/approve`, {
      method: "POST",
      credentials: "include",
    })
    fetchLedgers()
  }

  const handleReject = async (id: string) => {
    await fetch(`/admin/ledger/${id}/reject`, {
      method: "POST",
      credentials: "include",
    })
    fetchLedgers()
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "pending": return "orange"
      case "approved": return "green"
      case "rejected": return "red"
      default: return "grey"
    }
  }

  return (
    <Container className="divide-y p-0">
      <div className="flex items-center justify-between px-6 py-4">
        <Heading level="h2">Ledger - Deposit Approvals</Heading>
      </div>
      <div className="px-6 py-4">
        {loading ? (
          <p>Loading...</p>
        ) : ledgers.length === 0 ? (
          <p>No deposits found</p>
        ) : (
          <Table>
            <Table.Header>
              <Table.Row>
                <Table.HeaderCell>Customer ID</Table.HeaderCell>
                <Table.HeaderCell>Amount</Table.HeaderCell>
                <Table.HeaderCell>Status</Table.HeaderCell>
                <Table.HeaderCell>Tap Charge ID</Table.HeaderCell>
                <Table.HeaderCell>Actions</Table.HeaderCell>
              </Table.Row>
            </Table.Header>
            <Table.Body>
              {ledgers.map((ledger) => (
                <Table.Row key={ledger.id}>
                  <Table.Cell>{ledger.customer_id}</Table.Cell>
                  <Table.Cell>{ledger.amount} {ledger.currency}</Table.Cell>
                  <Table.Cell>
                    <Badge color={getStatusColor(ledger.status)}>{ledger.status}</Badge>
                  </Table.Cell>
                  <Table.Cell>{ledger.tap_charge_id || "-"}</Table.Cell>
                  <Table.Cell>
                    {ledger.status === "pending" && (
                      <div className="flex gap-2">
                        <Button size="small" variant="primary" onClick={() => handleApprove(ledger.id)}>
                          Approve
                        </Button>
                        <Button size="small" variant="danger" onClick={() => handleReject(ledger.id)}>
                          Reject
                        </Button>
                      </div>
                    )}
                  </Table.Cell>
                </Table.Row>
              ))}
            </Table.Body>
          </Table>
        )}
      </div>
    </Container>
  )
}

export const config = defineRouteConfig({
  label: "Ledger",
  icon: CurrencyDollar,
})

export default LedgerPage

