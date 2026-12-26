import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api, type Item, type User } from '../api'
import { Form, Modal, SearchBar, useData } from '../ui'

const iso = (hari: number) => new Date(Date.now() + hari * 864e5).toLocaleDateString('sv-SE', { timeZone: 'Asia/Jakarta' })

export default function Barang({ user }: { user: User }) {
  const [cari, setCari] = useState('')
  const [edit, setEdit] = useState<Item | 'baru' | null>(null)
  const [pinjam, setPinjam] = useState<Item | null>(null)
  const [pesan, setPesan] = useState('')
  const { data, error, muat } = useData<Item[]>(`/items?q=${encodeURIComponent(cari)}`)
  const navigate = useNavigate()
  const admin = user.role === 'admin'

  async function simpan(nilai: Record<string, string>) {
    const isi = { ...nilai, stok: Number(nilai.stok) }
    if (edit === 'baru') await api('/items', 'POST', isi)
    else await api(`/items/${edit!.id}`, 'PUT', isi)
    setEdit(null)
    muat()
  }
  async function hapus(item: Item) {
    if (!confirm(`Hapus ${item.nama}?`)) return
    setPesan('')
    await api(`/items/${item.id}`, 'DELETE').then(muat, (e: Error) => setPesan(e.message))
  }

  return (
    <>
      <div className="judul">
        <h1>Barang</h1>
        <SearchBar label="Cari nama, kategori, atau lokasi" value={cari} onChange={setCari} />
        {admin && <button className="utama" onClick={() => setEdit('baru')}>Tambah barang</button>}
      </div>
      {(error || pesan) && <p className="error" role="alert">{error || pesan}</p>}
      {data?.length === 0 && <p className="kosong">Tidak ada barang yang cocok.</p>}
      <div className="kisi">
        {data?.map((i) => (
          <article className="card" key={i.id}>
            <small>{i.kategori}</small>
            <h3>{i.nama}</h3>
            <p>{i.lokasi}</p>
            <p className={i.tersedia ? 'stok' : 'stok habis'}><b>{i.tersedia}</b> dari {i.stok} tersedia</p>
            <div className="aksi">
              <button className="utama" disabled={!i.tersedia} onClick={() => setPinjam(i)}>Pinjam</button>
              {admin && <button onClick={() => setEdit(i)}>Ubah</button>}
              {admin && <button className="bahaya" onClick={() => hapus(i)}>Hapus</button>}
            </div>
          </article>
        ))}
      </div>

      {edit && (
        <Modal judul={edit === 'baru' ? 'Tambah barang' : 'Ubah barang'} onClose={() => setEdit(null)}>
          <Form
            tombol="Simpan"
            onSubmit={simpan}
            onBatal={() => setEdit(null)}
            fields={(['nama', 'kategori', 'lokasi', 'stok'] as const).map((k) => ({
              name: k,
              label: k[0].toUpperCase() + k.slice(1),
              value: edit === 'baru' ? undefined : edit[k],
              ...(k === 'stok' && { type: 'number', min: 1, max: 1000 }),
            }))}
          />
        </Modal>
      )}
      {pinjam && (
        <Modal judul={`Pinjam ${pinjam.nama}`} onClose={() => setPinjam(null)}>
          <Form
            tombol="Ajukan"
            onBatal={() => setPinjam(null)}
            onSubmit={async (n) => {
              await api('/loans', 'POST', { ...n, item_id: pinjam.id, qty: Number(n.qty) })
              navigate('/peminjaman')
            }}
            fields={[
              { name: 'qty', label: 'Jumlah unit', type: 'number', min: 1, max: pinjam.tersedia, value: 1 },
              { name: 'keperluan', label: 'Keperluan' },
              { name: 'kembali', label: 'Tanggal kembali', type: 'date', min: iso(0), max: iso(14), value: iso(3), hint: 'Paling lama 14 hari' },
            ]}
          />
        </Modal>
      )}
    </>
  )
}
