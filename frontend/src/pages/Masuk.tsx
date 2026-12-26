import { Link } from 'react-router-dom'
import { api, type User } from '../api'
import { Form } from '../ui'

type Hasil = { token: string; user: User }

export default function Masuk({ daftar = false, onMasuk }: { daftar?: boolean; onMasuk: (h: Hasil) => void }) {
  const nim = { name: 'nim', label: 'NIM', pattern: '[0-9]{6,15}' }
  const fields = daftar
    ? [{ name: 'nama', label: 'Nama lengkap' }, nim, { name: 'password', label: 'Password', type: 'password', minLength: 8, hint: 'Minimal 8 karakter' }]
    : [nim, { name: 'password', label: 'Password', type: 'password' }]

  return (
    <section className="masuk">
      <div className="ajakan">
        <h1>Pinjam alat kampus tanpa bolak-balik ke lab.</h1>
        <p>Cek stok proyektor, kamera, sampai Arduino, lalu ajukan peminjaman dari sini.</p>
      </div>
      <div className="card">
        <h2>{daftar ? 'Buat akun' : 'Masuk'}</h2>
        <Form fields={fields} tombol={daftar ? 'Daftar' : 'Masuk'} onSubmit={async (nilai) => onMasuk(await api<Hasil>(daftar ? '/auth/register' : '/auth/login', 'POST', nilai))} />
        {daftar ? <p>Sudah punya akun? <Link to="/login">Masuk</Link></p> : <p>Belum punya akun? <Link to="/register">Daftar</Link></p>}
      </div>
    </section>
  )
}
