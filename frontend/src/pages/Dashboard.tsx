import { Link } from 'react-router-dom'
import type { Loan, Ringkasan, User } from '../api'
import { Badge, tanggal, useData } from '../ui'

export default function Dashboard({ user }: { user: User }) {
  const { data: r, error } = useData<Ringkasan>('/summary')
  const { data: loans } = useData<Loan[]>('/loans')
  const aktif = loans?.filter((l) => l.status === 'dipinjam' || l.status === 'diajukan')

  return (
    <>
      <div className="judul">
        <h1>Halo, {user.nama.split(' ')[0]}</h1>
        <Link className="tombol utama" to="/barang">{user.role === 'admin' ? 'Kelola barang' : 'Pinjam barang'}</Link>
      </div>
      {error && <p className="error">{error}</p>}
      {r && (
        <dl className="ringkasan">
          <div><dt>Jenis barang</dt><dd>{r.barang}</dd></div>
          <div><dt>Unit tersedia</dt><dd>{r.unit_tersedia}</dd></div>
          <div><dt>Menunggu persetujuan</dt><dd>{r.diajukan}</dd></div>
          <div><dt>Sedang dipinjam</dt><dd>{r.dipinjam}</dd></div>
        </dl>
      )}
      <h2>Peminjaman aktif</h2>
      {aktif?.length === 0 && <p className="kosong">Belum ada peminjaman aktif.</p>}
      <ul className="daftar">
        {aktif?.map((l) => (
          <li key={l.id}>
            <div>
              <strong>{l.barang}</strong> ({l.qty} unit)
              <small>{user.role === 'admin' && `${l.peminjam}, `}kembali {tanggal(l.kembali)}</small>
            </div>
            <Badge status={l.status} terlambat={l.terlambat} />
          </li>
        ))}
      </ul>
    </>
  )
}
