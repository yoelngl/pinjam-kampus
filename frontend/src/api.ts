const URL_API = import.meta.env.VITE_API_URL // alamat back-end, diatur lewat environment

export type User = { id: number; nama: string; nim: string; role: 'mahasiswa' | 'admin' }
export type Item = { id: number; nama: string; kategori: string; lokasi: string; stok: number; tersedia: number }
export type Status = 'diajukan' | 'dipinjam' | 'ditolak' | 'dikembalikan'
export type Loan = {
  id: number
  user_id: number
  item_id: number
  qty: number
  keperluan: string
  pinjam: string
  kembali: string
  status: Status
  peminjam: string
  barang: string
  terlambat: boolean
}
export type Ringkasan = { barang: number; unit_tersedia: number; diajukan: number; dipinjam: number }

export const token = {
  ambil: () => localStorage.getItem('token'),
  simpan: (nilai: string) => localStorage.setItem('token', nilai),
  hapus: () => localStorage.removeItem('token'),
}

export async function api<T = void>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  const t = token.ambil()
  if (t) headers.Authorization = `Bearer ${t}`

  let res: Response
  try {
    res = await fetch(`${URL_API}/api${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined })
  } catch {
    throw new Error('Server tidak bisa dihubungi')
  }
  if (res.status === 204) return undefined as T
  const data = await res.json()
  if (!res.ok) {
    if (res.status === 401 && t) {
      token.hapus() // token habis masa berlakunya, kembali ke halaman login
      window.location.assign('/login')
    }
    throw new Error(typeof data.detail === 'string' ? data.detail : 'Isian belum sesuai, periksa lagi')
  }
  return data
}
