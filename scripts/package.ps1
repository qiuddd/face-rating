param([string]$OutputDirectory = (Join-Path $PSScriptRoot '../../02_发布包'))
$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$dest = [IO.Directory]::CreateDirectory($OutputDirectory).FullName
Push-Location $root
try {
    node --test
    if ($LASTEXITCODE -ne 0) { throw 'Tests failed' }
    $version = (Get-Content package.json -Raw -Encoding UTF8 | ConvertFrom-Json).version
    $base = 'face-draft-' + $version + '-' + (Get-Date -Format 'yyyyMMdd-HHmmss')
    $file = Join-Path $dest "$base.zip"
    # 只列入运行文件。数据库、收款码、测试和历史目录不进入压缩包。
    $paths = @('server.js','votes.js','package.json','README.md','start.cmd',
        'docs/development.md','docs/maintenance.md','docs/changes.md',
        'public/favicon.ico','public/brand/ball.svg','public/brand/icon-32.png','public/brand/icon-192.png',
        'public/brand/icon-512.png','public/brand/apple-touch-icon.png','public/brand/preview.png',
        'public/brand/site.webmanifest','public/vendor/qrcode.js','public/vendor/LICENSE.txt',
        'public/index.html','public/css/style.css','public/black.woff2','public/OFL.txt','public/credits.txt')
    $html = Get-Content public/index.html -Raw -Encoding UTF8
    foreach ($match in [regex]::Matches($html, '<script src="/(js/[\w-]+\.js)"')) {
        $paths += 'public/' + $match.Groups[1].Value
    }
    foreach ($i in 0..11) {
        $folder = 'public/media/{0:D2}' -f $i
        $life = @(Get-ChildItem -LiteralPath $folder -File | Where-Object Name -Match '^life\.(jpg|webp|png)$')
        if ($life.Count -ne 1) { throw "Check $folder" }
        foreach ($name in @('portrait.png','court.jpg','video.mp4',$life[0].Name)) { $paths += "$folder/$name" }
    }
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    $zip = [IO.Compression.ZipFile]::Open($file, [IO.Compression.ZipArchiveMode]::Create)
    try {
        foreach ($item in $paths) {
            $full = Join-Path $root $item
            [void][IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, $full, $item, [IO.Compression.CompressionLevel]::Fastest)
        }
    } finally { $zip.Dispose() }
    $hash = (Get-FileHash -LiteralPath $file -Algorithm SHA256).Hash
    "$hash  $base.zip" | Set-Content -LiteralPath "$file.sha256" -Encoding ascii
    Write-Output $file
} finally { Pop-Location }
