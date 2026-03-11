// frontend/src/App.jsx
import { useState } from "react"
import { AuthProvider, useAuth } from "./context/AuthContext"
import AuthPage from "./pages/AuthPage"
import Dashboard from "./pages/Dashboard"
import Resumes from "./pages/Resumes"
import ScreenResume from "./pages/ScreenResume"
import Analytics from "./pages/Analytics"
import { LayoutDashboard, FileText, Upload, BarChart2, LogOut, Menu, X, ChevronRight } from "lucide-react"

const NAV_ITEMS = [
  { id: "dashboard", label: "Dashboard",    icon: LayoutDashboard },
  { id: "screen",    label: "Screen Resume", icon: Upload },
  { id: "resumes",   label: "Resumes",       icon: FileText },
  { id: "analytics", label: "Analytics",     icon: BarChart2 },
]

function Sidebar({ active, setActive, collapsed, setCollapsed }) {
  const { user, logout } = useAuth()

  return (
    <aside className={`flex flex-col h-screen bg-gray-900 border-r border-gray-800 transition-all duration-300 fixed z-30 ${collapsed ? "w-16" : "w-60"}`}>
      
      {/* Logo */}
      <div className="flex items-center justify-between px-3 py-4 border-b border-gray-800 min-h-[64px]">
        {!collapsed && (
          <div className="flex items-center gap-2 overflow-hidden">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center shrink-0">
              <FileText size={16} className="text-white" />
            </div>
            <span className="text-white font-semibold text-sm leading-tight">Resume<br/>Screener</span>
          </div>
        )}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="text-gray-400 hover:text-white p-1 rounded-lg hover:bg-gray-800 transition-colors ml-auto"
        >
          {collapsed ? <Menu size={18} /> : <X size={18} />}
        </button>
      </div>

      {/* Nav Items */}
      <nav className="flex-1 px-2 py-4 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const isActive = active === id
          return (
            <button
              key={id}
              onClick={() => setActive(id)}
              title={collapsed ? label : ""}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all
                ${isActive ? "bg-blue-600 text-white shadow-lg shadow-blue-600/20" : "text-gray-400 hover:bg-gray-800 hover:text-white"}
                ${collapsed ? "justify-center" : ""}`}
            >
              <Icon size={18} className="shrink-0" />
              {!collapsed && <span className="truncate">{label}</span>}
              {!collapsed && isActive && <ChevronRight size={14} className="ml-auto shrink-0" />}
            </button>
          )
        })}
      </nav>

      {/* User Info + Logout */}
      <div className="px-2 py-3 border-t border-gray-800">
        {!collapsed && (
          <div className="px-3 py-2 mb-2">
            <p className="text-white text-sm font-medium truncate">{user?.full_name}</p>
            <p className="text-gray-500 text-xs truncate">{user?.email}</p>
            <span className={`inline-block mt-1 text-xs px-2 py-0.5 rounded-full font-medium
              ${user?.role === "admin" ? "bg-purple-500/20 text-purple-400" : "bg-blue-500/20 text-blue-400"}`}>
              {user?.role}
            </span>
          </div>
        )}
        <button
          onClick={logout}
          title={collapsed ? "Sign out" : ""}
          className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium
            text-gray-400 hover:bg-red-500/10 hover:text-red-400 transition-all
            ${collapsed ? "justify-center" : ""}`}
        >
          <LogOut size={18} className="shrink-0" />
          {!collapsed && <span>Sign out</span>}
        </button>
      </div>
    </aside>
  )
}

function MainApp() {
  const [active, setActive]       = useState("dashboard")
  const [collapsed, setCollapsed] = useState(false)

  const renderPage = () => {
    switch (active) {
      case "dashboard":  return <Dashboard />
      case "screen":     return <ScreenResume />
      case "resumes":    return <Resumes />
      case "analytics":  return <Analytics />
      default:           return <Dashboard />
    }
  }

  return (
    <div className="flex min-h-screen bg-gray-950">
      <Sidebar
        active={active}
        setActive={setActive}
        collapsed={collapsed}
        setCollapsed={setCollapsed}
      />
      <main className={`flex-1 transition-all duration-300 overflow-auto ${collapsed ? "ml-16" : "ml-60"}`}>
        {renderPage()}
      </main>
    </div>
  )
}

function AppGate() {
  const { user, loading } = useAuth()
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-950">
        <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }
  return user ? <MainApp /> : <AuthPage />
}

export default function App() {
  return (
    <AuthProvider>
      <AppGate />
    </AuthProvider>
  )
}