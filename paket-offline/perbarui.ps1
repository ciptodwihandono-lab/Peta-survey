# Dijalankan oleh update.bat di dalam paket. Membaca lokasi sumber dari sumber.json lalu merakit ulang paket.
$ErrorActionPreference = 'Stop'
$paket = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$jf = Join-Path $PSScriptRoot 'sumber.json'
if (-not (Test-Path $jf)) { Write-Host 'sumber.json tidak ada. Paket ini tidak bisa diperbarui otomatis.'; exit 1 }
$s = Get-Content -Raw -Encoding UTF8 $jf | ConvertFrom-Json
$skrip = Join-Path $s.peta 'paket-offline\buat-paket.ps1'
if (-not (Test-Path $skrip)) {
  Write-Host "Folder sumber tidak ditemukan di komputer ini: $($s.peta)"
  Write-Host 'Pembaruan otomatis hanya bisa dari komputer tempat aplikasi dikembangkan.'
  Write-Host 'Di komputer lain: salin ulang seluruh folder paket dari komputer utama.'
  exit 1
}
Write-Host 'Menyalin versi terbaru aplikasi ... (tutup jendela server dulu bila sedang berjalan)'
& $skrip -Tujuan $paket -Peta $s.peta -Kehati $s.kehati
