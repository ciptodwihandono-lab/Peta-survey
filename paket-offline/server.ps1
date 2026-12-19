# Server lokal cadangan untuk komputer tanpa Node.js (hanya butuh PowerShell bawaan Windows).
# Menyajikan folder "situs" di http://localhost:8765/ , hanya dari komputer ini.
param([int]$Port = 8765, [switch]$TanpaBrowser)
$ErrorActionPreference = 'Stop'
$root = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..\situs'))
if (-not (Test-Path $root)) { Write-Host "Folder situs tidak ditemukan: $root"; exit 1 }
$tipe = @{ '.html'='text/html; charset=utf-8'; '.js'='text/javascript; charset=utf-8'; '.css'='text/css; charset=utf-8'; '.json'='application/json; charset=utf-8'; '.geojson'='application/geo+json';
  '.txt'='text/plain; charset=utf-8'; '.webmanifest'='application/manifest+json'; '.svg'='image/svg+xml'; '.png'='image/png'; '.jpg'='image/jpeg'; '.jpeg'='image/jpeg'; '.gif'='image/gif';
  '.webp'='image/webp'; '.ico'='image/x-icon'; '.wasm'='application/wasm'; '.pbf'='application/x-protobuf'; '.woff2'='font/woff2'; '.woff'='font/woff' }
$l = New-Object System.Net.HttpListener
$l.Prefixes.Add("http://127.0.0.1:$Port/"); $l.Prefixes.Add("http://localhost:$Port/")
try { $l.Start() } catch { Write-Host "Port $Port sedang dipakai atau tidak diizinkan: $($_.Exception.Message)"; exit 1 }
Write-Host "========================================="
Write-Host " Peta Offline berjalan:  http://localhost:$Port/"
Write-Host " Tutup jendela ini untuk menghentikan."
Write-Host "========================================="
if (-not $TanpaBrowser) { Start-Process "http://localhost:$Port/" }
while ($l.IsListening) {
  $c = $l.GetContext(); $rq = $c.Request; $rs = $c.Response
  try {
    $u = [Uri]::UnescapeDataString($rq.Url.AbsolutePath)
    if ($u -eq '/__ping') { $b = [Text.Encoding]::UTF8.GetBytes('peta-offline'); $rs.ContentType = 'text/plain'; $rs.OutputStream.Write($b, 0, $b.Length); continue }
    $f = [IO.Path]::GetFullPath((Join-Path $root ($u.TrimStart('/') -replace '/', '\')))
    if ($f -ne $root.TrimEnd('\') -and -not $f.StartsWith($root.TrimEnd('\') + '\')) { $rs.StatusCode = 403; continue }
    if (Test-Path $f -PathType Container) {
      if (-not $u.EndsWith('/')) { $rs.StatusCode = 301; $rs.RedirectLocation = $u + '/'; continue }
      $f = Join-Path $f 'index.html'
    }
    if (-not (Test-Path $f -PathType Leaf)) { $rs.StatusCode = 404; continue }
    $ext = [IO.Path]::GetExtension($f).ToLower()
    $rs.ContentType = if ($tipe.ContainsKey($ext)) { $tipe[$ext] } else { 'application/octet-stream' }
    $rs.Headers.Add('Cache-Control', 'no-cache')
    $fi = New-Object IO.FileInfo $f; $rs.ContentLength64 = $fi.Length
    if ($rq.HttpMethod -ne 'HEAD') { $fs = [IO.File]::OpenRead($f); try { $fs.CopyTo($rs.OutputStream) } finally { $fs.Dispose() } }
  } catch { } finally { try { $rs.Close() } catch { } }
}
