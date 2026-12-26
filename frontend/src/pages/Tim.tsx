const anggota = [
  { nama: 'Yoel Gabriel Nainggolan', nim: '103042400060' },
  { nama: 'Cevin Pratama Sundora', nim: '103042680001' },
]

export default function Tim() {
  return (
    <>
      <div className="judul"><h1>Tim PinjamKampus</h1></div>
      <p className="pengantar">Aplikasi ini kami kerjakan untuk mata kuliah Komputasi Awan dan Terdistribusi (CAK3EAB3).</p>
      <div className="kisi tim">
        {anggota.map((a) => (
          <article className="card" key={a.nim}>
            <span className="avatar" aria-hidden="true">{a.nama.split(' ').slice(0, 2).map((k) => k[0]).join('')}</span>
            <h2>{a.nama}</h2>
            <dl>
              <dt>NIM</dt><dd>{a.nim}</dd>
              <dt>Kelas</dt><dd>IF-48-PJJ-03</dd>
              <dt>Fakultas</dt><dd>Informatika</dd>
              <dt>Universitas</dt><dd>Telkom University</dd>
            </dl>
          </article>
        ))}
      </div>
    </>
  )
}
