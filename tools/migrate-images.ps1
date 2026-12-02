# Download all project images from the old Adobe My Portfolio site
# (taiwanwalk.myportfolio.com) into images/<project-id>/ and write data/gallery.js.
# Images are resized to max 2400 px wide and saved as JPEG (quality 85).
# Run by double-clicking "tools\download-old-images.bat" (or in PowerShell).

$ErrorActionPreference = 'Stop'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
Add-Type -AssemblyName System.Drawing

$Root   = Split-Path -Parent $PSScriptRoot
$Base   = 'https://taiwanwalk.myportfolio.com'
$MaxW   = 2400
$CdnRe  = 'https://pro2-bar-s3-cdn-cf\d*\.myportfolio\.com/[0-9a-f]+/([0-9a-f\-]{36})_rw_(\d+)\.(\w+)\?h=[0-9a-f]+'

function Expand([string]$c) {
  $n, $rest = $c.Split('|', 2)
  return "https://pro2-bar-s3-cdn-cf$n.myportfolio.com/89dac709c29670393edad8566727f31c/$rest"
}

$Jpeg = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq 'image/jpeg' }
$EncParams = New-Object System.Drawing.Imaging.EncoderParameters(1)
$EncParams.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter([System.Drawing.Imaging.Encoder]::Quality, [long]85)

function Save-Jpeg([string]$url, [string]$dest) {
  $tmp = [System.IO.Path]::GetTempFileName()
  try {
    Invoke-WebRequest -Uri $url -OutFile $tmp -UseBasicParsing
    $img = [System.Drawing.Image]::FromFile($tmp)
    try {
      $w = $img.Width; $h = $img.Height
      if ($w -gt $MaxW) { $h = [int]($h * $MaxW / $w); $w = $MaxW }
      $bmp = New-Object System.Drawing.Bitmap($w, $h)
      $g = [System.Drawing.Graphics]::FromImage($bmp)
      $g.Clear([System.Drawing.Color]::White)
      $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
      $g.DrawImage($img, 0, 0, $w, $h)
      $g.Dispose()
      $bmp.Save($dest, $Jpeg, $EncParams)
      $bmp.Dispose()
    } finally { $img.Dispose() }
  } finally { Remove-Item $tmp -ErrorAction SilentlyContinue }
}

# old page slug, new project id, cover image
$Map = @(
  @('cmk-taipei','cmk-ximen','1|928b9999-24d0-4293-b8a7-2aa7b10201ee_car_4x3.jpg?h=dba9e62dbf560e5ffe38680f73d09b82'),
  @('hotel-ed','hotel-ed','|b8587665-5899-40c3-b196-3fffd3dd9a32_car_4x3.jpg?h=a39a56b5fa92b572efb24e4e83150903'),
  @('2','sanben-qianqing','|1dd27633-3fe6-490a-a48e-b7409ef13c0c_car_4x3.jpg?h=cd56372110c3eca093edf3b9f1f24859'),
  @('3','minjun-factory','4|f834d533-8fbc-4129-b17b-086225ee3234_car_4x3.png?h=9e540e889ebcd3b6921375aee9ea21f0'),
  @('t-hub','t-hub-studio','|b39bcbde-cf1d-47c1-b292-f5e55d30cd98_car_4x3.png?h=3d6b8f79dbd3b58a3a8b40e1c7364c16'),
  @('1611943ee840a7','sanhui-twin-towers','4|52c5542b-7b13-43bc-bbb7-93de272938bd_car_4x3.png?h=14a2dbee1555903386a836f4b56d9f39'),
  @('1611945218d960','music-family','6|029ef65f-0907-4db0-9307-b2c407352aec_car_4x3.png?h=d845e2f0096386024f2e5f3b0fb86218'),
  @('at-taipei','biotech-taipei','3|4362169e-b13c-4a0b-a187-e309f176f210_car_4x3.jpg?h=b264617d4c391d5008dba694d2ed04c2'),
  @('no1','yuanchen-clinic','|8d2ddbb2-5465-4dd0-8685-ddf758f4e0eb_car_4x3.png?h=c5d8a6a961864eb3e1910878d1d20f6d'),
  @('23','karl-witte-guiyang','|b37023a3-49ed-4ff6-bece-3c091df5c800_car_4x3.png?h=1f9e4f36e553281e5bb5434c84254ec1'),
  @('24','neihu-traveler-house','6|a28f0564-517f-4395-9191-836d6a1a142d_car_4x3.png?h=7045f4418e34722451ab394552884b5d'),
  @('x5e20','weiren-dental','|83275f18-18f0-4e83-b4fc-434a9f252ad5_car_4x3.jpg?h=928e8c46ff673fe9e8dc2a15e440fda9'),
  @('4','syntrend','6|a600cc01-e3e0-4f25-ae80-5f171c8f6f69_car_4x3.jpg?h=bc7e29c582b36e41b3e1fdbda0723f32'),
  @('9','xianqingniang-reception','3|4438605b-e250-435b-940d-875eb739a14b_car_4x3.jpg?h=3f1df8845fdda27d62653d80170009c4'),
  @('5','yanji-residence','|1684398a-57e6-4e01-a924-4bd217e87623_car_4x3.jpg?h=e5039604677875b4d3a941b06218eede'),
  @('interior-design-x4e12','urban-industrial','1|25e91e77-8a25-4967-a4b8-d17f01031dd0_car_4x3.png?h=ec80f47b9b7e856faa7cdeae4db07108'),
  @('11','yide-construction','|86e268b8-776d-442a-960d-99cc328f3406_car_4x3.JPG?h=ad493cfd5a4bd428226889d79a10d96e'),
  @('10','ble-bakery','|841c1ec5-503d-439b-a1ea-ec1565bc9c02_car_4x3.JPG?h=e45be98334774d5a0c81eb0b133a8f23'),
  @('taipei-office','content-ed-net-office','|8711115d-338e-4077-b7cc-765e82a1f92c_car_4x3.jpg?h=d382aad5d30b71bc0dd180405f6dae38'),
  @('6','aesthetic-clinic','6|7c090455-f876-4e96-acde-e10a07f70b39_car_4x3.JPG?h=7a35b34dbc93755186426278b1394960'),
  @('crate-barrel-taipei-office','crate-barrel-office','6|0b37944b-6572-4cac-9fa9-b0fb9f640c9f_car_4x3.JPG?h=e850e333b363044787dae1181c809800'),
  @('12','wanmei-universal-design','5|6cd7ae90-5b67-426d-b6f7-1e4b3f1130e7_car_4x3.JPG?h=df4502bf34579c2bf926f746ffd90b74'),
  @('8','ntu-yemingzhu','6|a770b37f-e45f-4dc6-9e16-c4cc22bbc580_car_4x3.jpg?h=8f34b786f954d4955f3920170640cf93'),
  @('boss','film-boss-residence','1|2109fdee-4237-4085-ae8b-244d00eb5a8d_car_4x3.jpg?h=bd4dbcf6027df2bb83f1780141dbab26'),
  @('1','works-archive','|1a65bd1b-9cf9-4db4-a0dc-d05092fe6c23_car_4x3.jpg?h=42d888af1991021691b84591519c43ab'),
  @('farmalite-taiwan','farmalite-taiwan','4|58d0cbc7-3e2a-49f8-b30e-4b2154834074_car_4x3.png?h=4501f2825c8df96f6a34c0e362ddc406'),
  @('15','chuangxin-xinzhuang','1|cbac3da1-9c4c-4e8e-8a54-7dfe789e1fc9_car_4x3.jpg?h=79a94161b439aed7b0eb23edd75fc35f'),
  @('16','chuangxin-taishan','6|03a27514-e9f5-4603-8a1c-7cfe6bb98c18_car_4x3.jpg?h=653ecd3c96f7b4001deaab3101c8ad17'),
  @('21','yuanbang-guilin','1|26eca90a-c1ee-4c6a-a1a2-7391aac8c83d_car_4x3.jpg?h=e171242ddce7dc5ca009004dd336d794'),
  @('14','daxing-tianmu-villa','|be88f4a7-6894-4670-9f95-7fba1deea017_car_4x3.jpg?h=0bfa7e8bc476c158b6cb1a509d24af4c'),
  @('18','chengwei-precision','6|09c5f229-8d5d-4b06-83f0-59b63b0ef493_car_4x3.jpg?h=60ab279a30224a76733a508016cad3a9'),
  @('17','hongde-beitou','|8ab80cbd-9344-4813-b9e8-e1ef173c15c5_car_4x3.jpg?h=4dd5a9b43f87bd4a76ed0b3077d7e477'),
  @('22','xianglu-beitou','2|3b87591e-6883-4eca-9c7f-734764263f08_car_4x3.png?h=d02d0839d822cddab7bbee009d121a31'),
  @('20','nanzhu-neihu','1|273af47f-79c6-4c77-a1c3-82c8621cdc9d_car_4x3.jpg?h=56a99c71b76e1bf8e3dc145bf262f0dd'),
  @('19','changhong-beitou','1|928ac3aa-2b82-4758-9689-ef8a8566416b_car_4x3.jpg?h=d5ccc08cfa3c7354ecae000f8820fab8'),
  @('a-joe-works','a-joe-works','3|ecf73d65-e44f-408d-bdb9-770f36d5f6da_car_4x3.jpg?h=8ae49b0993f38afadbfb014f76a0fc75')
)

$Gallery = [ordered]@{}
$i = 0
foreach ($row in $Map) {
  $i++
  $old, $id, $cover = $row
  $dir = Join-Path $Root "images\$id"
  New-Item -ItemType Directory -Force -Path $dir | Out-Null
  Write-Host ("[{0}/{1}] {2}" -f $i, $Map.Count, $id) -ForegroundColor Cyan

  $coverPath = Join-Path $dir 'cover.jpg'
  if (-not (Test-Path $coverPath)) {
    try { Save-Jpeg (Expand $cover) $coverPath } catch { Write-Warning "  cover failed: $_" }
  }

  try { $html = (Invoke-WebRequest -Uri "$Base/$old" -UseBasicParsing).Content }
  catch { Write-Warning "  page failed: $_"; continue }

  # keep first-seen order, largest size per image
  $best = [ordered]@{}
  foreach ($m in [regex]::Matches($html, $CdnRe)) {
    $uuid = $m.Groups[1].Value; $size = [int]$m.Groups[2].Value
    if (-not $best.Contains($uuid) -or $best[$uuid].Size -lt $size) {
      $best[$uuid] = @{ Url = $m.Value; Size = $size }
    }
  }
  $files = @()
  $n = 0
  foreach ($k in $best.Keys) {
    $n++
    $name = '{0:D2}.jpg' -f $n
    $dest = Join-Path $dir $name
    if (-not (Test-Path $dest)) {
      try { Save-Jpeg $best[$k].Url $dest; Write-Host "  $name" }
      catch { Write-Warning "  $name failed: $_"; continue }
    }
    $files += $name
  }
  $Gallery[$id] = $files
}

$json = ($Gallery | ConvertTo-Json -Depth 3 -Compress)
$out = "// Generated by tools/migrate-images.ps1`nwindow.GALLERY = $json;`n"
[System.IO.File]::WriteAllText((Join-Path $Root 'data\gallery.js'), $out, (New-Object System.Text.UTF8Encoding($false)))
Write-Host ""
Write-Host "Done. Images saved under images\, list written to data\gallery.js" -ForegroundColor Green
Read-Host "Press Enter to close"
