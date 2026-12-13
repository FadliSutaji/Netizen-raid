param([string]$Destination = 'C:\Users\Fadli\Downloads\Netizen-Raid\Development\Preview-v033-C-Final')
$ErrorActionPreference = 'Stop'
$allowed = 'C:\Users\Fadli\Downloads\Netizen-Raid\Development\Preview-v033-C-Final'
if ([IO.Path]::GetFullPath($Destination) -ne $allowed) { throw 'Tujuan harus folder preview khusus di Development.' }
if (Test-Path -LiteralPath $Destination) { throw 'Folder preview sudah ada. Tidak ada file yang ditimpa.' }
$staged = "$Destination.setup-$([guid]::NewGuid().ToString('N'))"

New-Item -ItemType Directory -Path (Join-Path $staged 'dist') | Out-Null
$files = 'Preview-C-Final.html','QA-Free.txt','QA-Offline.txt','dist\index.html','dist\interactive-offline.html'
foreach ($file in $files) {
 $source = Join-Path $PSScriptRoot $file
 $copy = Join-Path $staged $file
 Copy-Item -LiteralPath $source -Destination $copy
 if ((Get-FileHash -LiteralPath $source).Hash -ne (Get-FileHash -LiteralPath $copy).Hash) { throw "Hash tidak cocok: $file" }
}
Rename-Item -LiteralPath $staged -NewName 'Preview-v033-C-Final' -ErrorAction Stop
Write-Output (Join-Path $Destination 'Preview-C-Final.html')

