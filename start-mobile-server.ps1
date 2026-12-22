param(
  [int]$Port = 8780
)

$RootDir = [System.IO.Path]::GetFullPath($PSScriptRoot)
$Listener = New-Object System.Net.Sockets.TcpListener([System.Net.IPAddress]::Any, $Port)
$Listener.Start()

$LanIps = @()
try {
  $LanIps = [System.Net.Dns]::GetHostAddresses([System.Net.Dns]::GetHostName()) |
    Where-Object { $_.AddressFamily -eq [System.Net.Sockets.AddressFamily]::InterNetwork -and $_.ToString() -notlike '127.*' } |
    ForEach-Object { $_.ToString() }
} catch {}

Write-Host "Hub Laconio static server listening on http://127.0.0.1:$Port/"
foreach ($ip in $LanIps) {
  Write-Host "Mobile Wi-Fi / LAN URL: http://$($ip):$Port/"
}

$MimeMap = @{
  '.html' = 'text/html; charset=utf-8'
  '.css'  = 'text/css; charset=utf-8'
  '.js'   = 'application/javascript; charset=utf-8'
  '.json' = 'application/json; charset=utf-8'
  '.png'  = 'image/png'
  '.jpg'  = 'image/jpeg'
  '.jpeg' = 'image/jpeg'
  '.svg'  = 'image/svg+xml'
  '.webp' = 'image/webp'
  '.ico'  = 'image/x-icon'
}

try {
  while ($true) {
    $client = $Listener.AcceptTcpClient()
    try {
      $stream = $client.GetStream()
      $client.ReceiveTimeout = 5000
      $reader = New-Object System.IO.StreamReader($stream, [System.Text.Encoding]::ASCII, $false, 1024, $true)
      $reqLine = $reader.ReadLine()
      if ([string]::IsNullOrWhiteSpace($reqLine)) { continue }

      while ($true) {
        $hdr = $reader.ReadLine()
        if ($null -eq $hdr -or $hdr -eq '') { break }
      }

      $parts = $reqLine.Split(' ')
      $method = if ($parts.Length -ge 1) { $parts[0].ToUpperInvariant() } else { 'GET' }
      $rawTarget = if ($parts.Length -ge 2) { $parts[1] } else { '/' }
      $urlPath = ($rawTarget -split '\?')[0]
      $urlPath = [System.Uri]::UnescapeDataString($urlPath).TrimStart('/')
      if ([string]::IsNullOrWhiteSpace($urlPath)) { $urlPath = 'index.html' }

      $relPath = $urlPath -replace '/', [System.IO.Path]::DirectorySeparatorChar
      $fullPath = [System.IO.Path]::GetFullPath((Join-Path $RootDir $relPath))
      $safeRoot = if ($RootDir.EndsWith('\')) { $RootDir } else { "$RootDir\" }

      if ($method -ne 'GET' -and $method -ne 'HEAD') {
        $body = [System.Text.Encoding]::UTF8.GetBytes('Method Not Allowed')
        $head = [System.Text.Encoding]::ASCII.GetBytes("HTTP/1.1 405 Method Not Allowed`r`nContent-Length: $($body.Length)`r`nConnection: close`r`n`r`n")
        $stream.Write($head, 0, $head.Length)
        $stream.Write($body, 0, $body.Length)
      } elseif (($fullPath.StartsWith($safeRoot, [System.StringComparison]::OrdinalIgnoreCase)) -and (Test-Path $fullPath -PathType Leaf)) {
        $bytes = [System.IO.File]::ReadAllBytes($fullPath)
        $ext = [System.IO.Path]::GetExtension($fullPath).ToLowerInvariant()
        $mime = if ($MimeMap.ContainsKey($ext)) { $MimeMap[$ext] } else { 'application/octet-stream' }
        $head = [System.Text.Encoding]::ASCII.GetBytes("HTTP/1.1 200 OK`r`nContent-Type: $mime`r`nContent-Length: $($bytes.Length)`r`nCache-Control: no-cache`r`nConnection: close`r`n`r`n")
        $stream.Write($head, 0, $head.Length)
        if ($method -eq 'GET') { $stream.Write($bytes, 0, $bytes.Length) }
      } else {
        $body = [System.Text.Encoding]::UTF8.GetBytes('Not Found')
        $head = [System.Text.Encoding]::ASCII.GetBytes("HTTP/1.1 404 Not Found`r`nContent-Length: $($body.Length)`r`nConnection: close`r`n`r`n")
        $stream.Write($head, 0, $head.Length)
        if ($method -eq 'GET') { $stream.Write($body, 0, $body.Length) }
      }
    } catch {
    } finally {
      try { $client.Close() } catch {}
    }
  }
} finally {
  $Listener.Stop()
}
