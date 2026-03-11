// frontend/src/context/AuthContext.jsx
import { createContext, useContext, useState, useEffect } from "react"
import { getMe, logout as apiLogout } from "../api"

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser]       = useState(null)
  const [token, setToken]     = useState(() => localStorage.getItem("rs_token"))
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!token) { setLoading(false); return }
    getMe()
      .then(res => { if (res.data.success) setUser(res.data.user) })
      .catch(() => handleLogout())
      .finally(() => setLoading(false))
  }, [])

  function saveSession(tok, usr) {
    localStorage.setItem("rs_token", tok)
    setToken(tok)
    setUser(usr)
  }

  function handleLogout() {
    if (token) apiLogout().catch(() => {})
    localStorage.removeItem("rs_token")
    setToken(null)
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, token, loading, saveSession, logout: handleLogout }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)