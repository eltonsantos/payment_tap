import { createContext, useContext, useState, useEffect, ReactNode } from "react"
import { storage } from "@/lib/storage"
import { medusaClient } from "@/lib/medusa"

type AuthContextType = {
  token: string | null
  isLoading: boolean
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>
  register: (email: string, password: string, firstName?: string, lastName?: string) => Promise<{ success: boolean; error?: string }>
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    loadToken()
  }, [])

  const loadToken = async () => {
    try {
      const storedToken = await storage.getItem("auth_token")
      if (storedToken) {
        setToken(storedToken)
      }
    } catch (e) {
      console.error("Failed to load token", e)
    } finally {
      setIsLoading(false)
    }
  }

  const login = async (email: string, password: string) => {
    try {
      const result = await medusaClient.auth.login(email, password)
      console.log("Login result:", result)
      if (result.token) {
        await storage.setItem("auth_token", result.token)
        setToken(result.token)
        return { success: true }
      }
      return { success: false, error: result.message || "Login failed" }
    } catch (e: any) {
      console.error("Login error:", e)
      return { success: false, error: e.message }
    }
  }

  const register = async (email: string, password: string, firstName?: string, lastName?: string) => {
    try {
      const authResult = await medusaClient.auth.register(email, password)
      console.log("Register auth result:", authResult)
      if (authResult.token) {
        const customerResult = await medusaClient.customers.create(
          { email, first_name: firstName, last_name: lastName },
          authResult.token
        )
        console.log("Customer create result:", customerResult)
        await storage.setItem("auth_token", authResult.token)
        setToken(authResult.token)
        return { success: true }
      }
      return { success: false, error: authResult.message || "Registration failed" }
    } catch (e: any) {
      console.error("Register error:", e)
      return { success: false, error: e.message }
    }
  }

  const logout = async () => {
    await storage.removeItem("auth_token")
    setToken(null)
  }

  return (
    <AuthContext.Provider value={{ token, isLoading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) throw new Error("useAuth must be used within AuthProvider")
  return context
}
