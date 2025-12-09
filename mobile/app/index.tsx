import { Redirect } from "expo-router"
import { useAuth } from "@/contexts/AuthContext"
import { View, ActivityIndicator, StyleSheet } from "react-native"

export default function Index() {
  const { token, isLoading } = useAuth()

  if (isLoading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color="#6366f1" />
      </View>
    )
  }

  if (token) {
    return <Redirect href="/(auth)/wallet" />
  }

  return <Redirect href="/login" />
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#0f172a",
  },
})

