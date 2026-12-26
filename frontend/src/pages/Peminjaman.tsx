import { useState } from 'react'
import { api, type Loan, type Status, type User } from '../api'
import { Badge, Form, Modal, tanggal, useData } from '../ui'

export default function Peminjaman({ user }: { user: User }) {
  const { data, error, muat } = useData<Loan[]>('/loans')
  const [edit, setEdit] = useState<Loan | null>(null)
  const [pesan, setPesan] = useState('')
  const admin = user.role === 'admin'

  function jalankan(aksi: Promise<unknown>) {
    setPesan('')
    aksi.then(muat, (e: Error) => setPesan(e.message))
  }
  const status = (l: Loan, s: Status) => jalankan(api(`/loans/${l.id}/status`, 'PUT', { status: s }))
  const hapus = (l: Loan) => confirm(`Hapus peminjaman ${l.barang}?`) && jalankan(api(`/loans/${l.id}`, 'DELETE'))

  return (
    <>
      <div className="judul"><h1>{admin ? 'Semua peminjaman' : 'Peminjaman saya'}</h1></div>
      {(error || pesan) && <p className="error" role="alert">{error || pesan}</p>}
      {data?.length === 0 && <p className="kosong">Belum ada peminjaman. Pilih barang dulu di halaman Barang.</p>}
      {!!data?.length && (
        <div className="gulir">
          <table>
            <thead>
              <tr><th>Barang</th>{admin && <th>Peminjam</th>}<th>Keperluan</th><th>Pinjam</th><th>Kembali</th><th>Status</th><th>Aksi</th></tr>
            </thead>
            <tbody>
              {data.map((l) => (
                <tr key={l.id}>
                  <td><strong>{l.barang}</strong> ({l.qty})</td>
                  {admin && <td>{l.peminjam}</td>}
                  <td>{l.keperluan}</td>
                  <td>{tanggal(l.pinjam)}</td>
                  <td>{tanggal(l.kembali)}</td>
                  <td><Badge status={l.status} terlambat={l.terlambat} /></td>
                  <td className="aksi">
                    {admin && l.status === 'diajukan' && <button className="utama" onClick={() => status(l, 'dipinjam')}>Setujui</button>}
                    {admin && l.status === 'diajukan' && <button onClick={() => status(l, 'ditolak')}>Tolak</button>}
                    {admin && l.status === 'dipinjam' && <button className="utama" onClick={() => status(l, 'dikembalikan')}>Sudah kembali</button>}
                    {!admin && l.status === 'diajukan' && <button onClick={() => setEdit(l)}>Ubah</button>}
                    {(admin ? l.status !== 'dipinjam' : l.status === 'diajukan') && (
                      <button className="bahaya" onClick={() => hapus(l)}>{admin ? 'Hapus' : 'Batalkan'}</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {edit && (
        <Modal judul={`Ubah peminjaman ${edit.barang}`} onClose={() => setEdit(null)}>
          <Form
            tombol="Simpan"
            onBatal={() => setEdit(null)}
            onSubmit={async (n) => {
              await api(`/loans/${edit.id}`, 'PUT', { ...n, qty: Number(n.qty) })
              setEdit(null)
              muat()
            }}
            fields={[
              { name: 'qty', label: 'Jumlah unit', type: 'number', min: 1, value: edit.qty },
              { name: 'keperluan', label: 'Keperluan', value: edit.keperluan },
              { name: 'kembali', label: 'Tanggal kembali', type: 'date', value: edit.kembali },
            ]}
          />
        </Modal>
      )}
    </>
  )
}
