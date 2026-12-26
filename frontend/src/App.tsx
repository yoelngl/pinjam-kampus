import { useEffect, useState } from 'react'
import { Navigate, NavLink, Outlet, Route, Routes } from 'react-router-dom'
import { api, token, type User } from './api'
import Barang from './pages/Barang'
import Dashboard from './pages/Dashboard'
import Masuk from './pages/Masuk'
import Peminjaman from './pages/Peminjaman'
import Pengguna from './pages/Pengguna'
import Tim from './pages/Tim'

function Layout({ user, onKeluar }: { user: User | null; onKeluar: () => void }) {
  return (
    <>
      <header>
        <NavLink to="/" className="merek"><img src="/logo.svg" alt="" />PinjamKampus</NavLink>
        <nav>
          {user && <NavLink to="/" end>Dashboard</NavLink>}
          {user && <NavLink to="/barang">Barang</NavLink>}
          {user && <NavLink to="/peminjaman">Peminjaman</NavLink>}
          {user?.role === 'admin' && <NavLink to="/pengguna">Pengguna</NavLink>}
          <NavLink to="/tim">Tim</NavLink>
          {!user && <NavLink to="/login">Masuk</NavLink>}
        </nav>
        {user && <button onClick={onKeluar}>Keluar</button>}
      </header>
      <main><Outlet /></main>
    </>
  )
}

export default function App() {
  const [user, setUser] = useState<User | null>(null)
  const [siap, setSiap] = useState(!token.ambil())

  useEffect(() => {
    if (token.ambil()) api<User>('/auth/me').then(setUser, () => {}).finally(() => setSiap(true))
  }, [])

  function masuk(hasil: { token: string; user: User }) {
    token.simpan(hasil.token)
    setUser(hasil.user)
  }
  function keluar() {
    token.hapus()
    setUser(null)
  }

  if (!siap) return <p className="memuat">Memuat...</p>
  return (
    <Routes>
      <Route element={<Layout user={user} onKeluar={keluar} />}>
        <Route path="/tim" element={<Tim />} />
        {user ? (
          <>
            <Route path="/" element={<Dashboard user={user} />} />
            <Route path="/barang" element={<Barang user={user} />} />
            <Route path="/peminjaman" element={<Peminjaman user={user} />} />
            {user.role === 'admin' && <Route path="/pengguna" element={<Pengguna user={user} />} />}
            <Route path="*" element={<Navigate to="/" replace />} />
          </>
        ) : (
          <>
            <Route path="/login" element={<Masuk key="login" onMasuk={masuk} />} />
            <Route path="/register" element={<Masuk key="register" daftar onMasuk={masuk} />} />
            <Route path="*" element={<Navigate to="/login" replace />} />
          </>
        )}
      </Route>
    </Routes>
  )
}
