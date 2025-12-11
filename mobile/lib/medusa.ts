import { Platform } from "react-native"

const getBackendUrl = () => {
  if (Platform.OS === "web") {
    return "http://localhost:9000"
  }
  if (Platform.OS === "android") {
    return "http://10.0.2.2:9000"
  }
  return "http://localhost:9000"
}

const BACKEND_URL = getBackendUrl()
const PUBLISHABLE_KEY = process.env.EXPO_PUBLIC_MEDUSA_PUBLISHABLE_KEY || ""

export const medusaClient = {
  baseUrl: BACKEND_URL,

  auth: {
    async register(email: string, password: string) {
      const res = await fetch(`${BACKEND_URL}/auth/customer/emailpass/register`, {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "x-publishable-api-key": PUBLISHABLE_KEY,
        },
        body: JSON.stringify({ email, password }),
      })
      return res.json()
    },

    async login(email: string, password: string) {
      const res = await fetch(`${BACKEND_URL}/auth/customer/emailpass`, {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "x-publishable-api-key": PUBLISHABLE_KEY,
        },
        body: JSON.stringify({ email, password }),
      })
      return res.json()
    },
  },

  customers: {
    async create(data: { email: string; first_name?: string; last_name?: string }, token: string) {
      const res = await fetch(`${BACKEND_URL}/store/customers`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-publishable-api-key": PUBLISHABLE_KEY,
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(data),
      })
      return res.json()
    },

    async me(token: string) {
      const res = await fetch(`${BACKEND_URL}/store/customers/me`, {
        headers: { 
          "x-publishable-api-key": PUBLISHABLE_KEY,
          Authorization: `Bearer ${token}`,
        },
      })
      return res.json()
    },
  },

  wallet: {
    async get(token: string) {
      const res = await fetch(`${BACKEND_URL}/store/wallet`, {
        headers: { 
          "x-publishable-api-key": PUBLISHABLE_KEY,
          Authorization: `Bearer ${token}`,
        },
      })
      return res.json()
    },

    async deposit(amount: number, token: string) {
      const res = await fetch(`${BACKEND_URL}/store/wallet/deposit`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-publishable-api-key": PUBLISHABLE_KEY,
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ amount }),
      })
      return res.json()
    },

    async verify(tap_id: string, token: string) {
      const res = await fetch(`${BACKEND_URL}/store/wallet/verify`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-publishable-api-key": PUBLISHABLE_KEY,
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ tap_id }),
      })
      return res.json()
    },
  },
}
