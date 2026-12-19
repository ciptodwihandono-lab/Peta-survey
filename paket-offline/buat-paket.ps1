# Merakit paket Peta Offline dari salinan aplikasi di komputer ini.
#   powershell -File buat-paket.ps1                      (hasil di D:\Peta-Offline)
#   powershell -File buat-paket.ps1 -Tujuan E:\Lain
# Daftar berkas Peta Survei diambil dari .github\workflows\pages.yml, jadi selalu sama dengan versi yang diterbitkan.
# KEHATI disalin seluruh foldernya (kecuali README.md), sama seperti alur penerbitannya.
param(
  [string]$Tujuan = 'D:\Peta-Offline',
  [string]$Peta = 'D:\Peta-survey',
  [string]$Kehati = 'D:\deha\apps\survei-kehati'
)
$ErrorActionPreference = 'Stop'
$ini = $PSScriptRoot
foreach ($p in @($Peta, $Kehati)) { if (-not (Test-Path (Join-Path $p 'index.html'))) { throw "Folder aplikasi tidak valid: $p" } }
$tujuan = [IO.Path]::GetFullPath($Tujuan)
if ($tujuan.TrimEnd('\') -in @($Peta.TrimEnd('\'), $Kehati.TrimEnd('\'))) { throw 'Tujuan tidak boleh sama dengan folder sumber.' }

$situs = Join-Path $tujuan 'situs'
foreach ($d in @($tujuan, (Join-Path $tujuan 'server'), $situs)) { New-Item -ItemType Directory -Force $d | Out-Null }

# --- Peta Survei: sesuai daftar cp di pages.yml
$yml = Get-Content -Raw -Encoding UTF8 (Join-Path $Peta '.github\workflows\pages.yml')
$m = [regex]::Match($yml, 'cp -r (?<daftar>[^\r\n]+?) _site/')
if (-not $m.Success) { throw 'Daftar berkas tidak ditemukan di pages.yml' }
$daftar = $m.Groups['daftar'].Value -split '\s+' | Where-Object { $_ }
$dst = Join-Path $situs 'peta-survey'
if (Test-Path $dst) { Remove-Item $dst -Recurse -Force }
New-Item -ItemType Directory -Force $dst | Out-Null
$n = 0
foreach ($it in $daftar) {
  # Get-Item (bukan Get-ChildItem) agar folder seperti vendor dan data-nama dikembalikan sebagai folder itu sendiri.
  $cocok = Get-Item -Path (Join-Path $Peta $it) -ErrorAction SilentlyContinue
  if (-not $cocok) { Write-Warning "Tidak ada: $it"; continue }
  # Folder disalin ke tujuan bernama sama; bila tujuan sudah ada, Copy-Item meratakan isinya ke folder induk.
  foreach ($c in $cocok) { if ($c.PSIsContainer) { Copy-Item $c.FullName (Join-Path $dst $c.Name) -Recurse -Force } else { Copy-Item $c.FullName $dst -Force }; $n++ }
}
Write-Host "Peta Survei: $n item disalin."

# --- KEHATI: seluruh folder
$dk = Join-Path $situs 'kehati'
if (Test-Path $dk) { Remove-Item $dk -Recurse -Force }
robocopy $Kehati $dk /E /XF README.md /NFL /NDL /NJH /NJS /NP | Out-Null
if ($LASTEXITCODE -ge 8) { throw "robocopy gagal (kode $LASTEXITCODE)" }
Write-Host 'Survei KEHATI: folder disalin.'

# --- Daftar berkas yang disimpan service worker saat dipakai (bukan saat dipasang): tombol "Siapkan" di halaman awal memanaskannya.
function Get-Daftar($akar, $sub) {
  $hasil = @()
  foreach ($s in $sub) { $d = Join-Path $akar $s; if (Test-Path $d) { $hasil += Get-ChildItem $d -Recurse -File | ForEach-Object { $_.FullName.Substring($akar.Length + 1).Replace('\', '/') } } }
  return ,@($hasil)
}
$manifest = [ordered]@{
  'peta-survey' = (Get-Daftar $dst @('vendor\ai'))
  'kehati'      = (Get-Daftar $dk @('vendor\ai', 'data', 'model'))
}
$manifest | ConvertTo-Json -Depth 4 | Set-Content -Encoding UTF8 (Join-Path $situs 'berkas.json')

# --- Server dan skrip
Copy-Item (Join-Path $ini 'situs-index.html') (Join-Path $situs 'index.html') -Force
foreach ($f in 'server.js', 'server.ps1', 'perbarui.ps1') { Copy-Item (Join-Path $ini $f) (Join-Path $tujuan "server\$f") -Force }
foreach ($f in 'jalankan.bat', 'install.bat', 'update.bat', 'BACA.txt') { Copy-Item (Join-Path $ini $f) (Join-Path $tujuan $f) -Force }
@{ peta = $Peta; kehati = $Kehati; dibuat = (Get-Date).ToString('s') } | ConvertTo-Json | Set-Content -Encoding UTF8 (Join-Path $tujuan 'server\sumber.json')

$ukuran = (Get-ChildItem $tujuan -Recurse -File | Measure-Object Length -Sum).Sum / 1MB
Write-Host ('Paket siap: {0}  ({1:N0} MB). Jalankan jalankan.bat.' -f $tujuan, $ukuran)
