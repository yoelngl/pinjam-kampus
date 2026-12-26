import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { api, type Status } from './api'

export function useData<T>(path: string) {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState('')
  const terakhir = useRef(0)
  const muat = useCallback(() => {
    const urutan = ++terakhir.current // jawaban lama yang datang belakangan diabaikan
    api<T>(path).then(
      (hasil) => urutan === terakhir.current && (setData(hasil), setError('')),
      (e: Error) => urutan === terakhir.current && setError(e.message),
    )
  }, [path])
  useEffect(muat, [muat])
  return { data, error, muat }
}

export function Badge({ status, terlambat }: { status: Status; terlambat: boolean }) {
  return <span className={`badge ${terlambat ? 'terlambat' : status}`}>{terlambat ? 'terlambat' : status}</span>
}

export function SearchBar({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) {
  return (
    <input className="cari" type="search" aria-label={label} placeholder={label} value={value} onChange={(e) => onChange(e.target.value)} />
  )
}

export function Modal({ judul, onClose, children }: { judul: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => ref.current?.showModal(), [])
  return (
    <dialog ref={ref} onClose={onClose} aria-labelledby="judul-modal">
      <h2 id="judul-modal">{judul}</h2>
      {children}
    </dialog>
  )
}

type Field = {
  name: string
  label: string
  type?: string
  value?: string | number
  min?: string | number
  max?: string | number
  minLength?: number
  pattern?: string
  hint?: string
  options?: string[]
}

export function Form({ fields, tombol, onSubmit, onBatal }: {
  fields: Field[]
  tombol: string
  onSubmit: (nilai: Record<string, string>) => Promise<void>
  onBatal?: () => void
}) {
  const [error, setError] = useState('')
  const [sibuk, setSibuk] = useState(false)

  async function kirim(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const nilai = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>
    setSibuk(true)
    setError('')
    try {
      await onSubmit(nilai)
    } catch (err) {
      setError((err as Error).message)
      setSibuk(false)
    }
  }

  return (
    <form onSubmit={kirim}>
      {fields.map(({ name, label, value, options, hint, ...attr }) => (
        <label key={name}>
          {label}
          {options ? (
            <select name={name} defaultValue={value}>
              {options.map((o) => <option key={o}>{o}</option>)}
            </select>
          ) : (
            <input name={name} defaultValue={value} required maxLength={120} {...attr} />
          )}
          {hint && <small>{hint}</small>}
        </label>
      ))}
      {error && <p className="error" role="alert">{error}</p>}
      <div className="aksi">
        <button className="utama" disabled={sibuk}>{tombol}</button>
        {onBatal && <button type="button" onClick={onBatal}>Batal</button>}
      </div>
    </form>
  )
}

export const tanggal = (iso: string) =>
  new Date(iso + 'T00:00:00').toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
