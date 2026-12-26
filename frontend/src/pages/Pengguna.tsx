import { useState } from 'react'
import { api, type User } from '../api'
import { Form, Modal, useData } from '../ui'

export default function Pengguna({ user }: { user: User }) {
  const { data, error, muat } = useData<User[]>('/users')
  const [edit, setEdit] = useState<User | 'baru' | null>(null)
  const [pesan, setPesan] = useState('')
  const lama = edit === 'baru' ? null : edit

  function hapus(u: User) {
    if (!confirm(`Hapus ${u.nama}?`)) return
    setPesan('')
    api(`/users/${u.id}`, 'DELETE').then(muat, (e: Error) => setPesan(e.message))
  }

  return (
    <>
      <div className="judul">
        <h1>Pengguna</h1>
        <button className="utama" onClick={() => setEdit('baru')}>Tambah pengguna</button>
      </div>
      {(error || pesan) && <p className="error" role="alert">{error || pesan}</p>}
      <div className="gulir">
        <table>
          <thead><tr><th>Nama</th><th>NIM</th><th>Peran</th><th>Aksi</th></tr></thead>
          <tbody>
            {data?.map((u) => (
              <tr key={u.id}>
                <td><strong>{u.nama}</strong></td>
                <td>{u.nim}</td>
                <td>{u.role}</td>
                <td className="aksi">
                  <button onClick={() => setEdit(u)}>Ubah</button>
                  {u.id !== user.id && <button className="bahaya" onClick={() => hapus(u)}>Hapus</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {edit && (
        <Modal judul={lama ? 'Ubah pengguna' : 'Tambah pengguna'} onClose={() => setEdit(null)}>
          <Form
            tombol="Simpan"
            onBatal={() => setEdit(null)}
            onSubmit={async (n) => {
              await (lama ? api(`/users/${lama.id}`, 'PUT', n) : api('/users', 'POST', n))
              setEdit(null)
              muat()
            }}
            fields={[
              { name: 'nama', label: 'Nama lengkap', value: lama?.nama },
              { name: 'nim', label: 'NIM', value: lama?.nim, pattern: '[0-9]{6,15}' },
              { name: 'role', label: 'Peran', value: lama?.role, options: ['mahasiswa', 'admin'] },
              ...(lama ? [] : [{ name: 'password', label: 'Password', type: 'password', minLength: 8 }]),
            ]}
          />
        </Modal>
      )}
    </>
  )
}
