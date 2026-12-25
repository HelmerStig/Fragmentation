$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Drawing
$root=Join-Path $PSScriptRoot '../Slave'
$atlas=(Get-Content "$root/AutoSprite/FrontAirRecoil.json" -Raw | ConvertFrom-Json).frames
$src=[Drawing.Bitmap]::FromFile("$root/AutoSprite/FrontAirRecoil.png")
$dest=[Drawing.Bitmap]::new(3840,3840)
$g=[Drawing.Graphics]::FromImage($dest)
$g.CompositingMode=[Drawing.Drawing2D.CompositingMode]::SourceCopy
# One cell per film frame from the first knockback through the last bound pose.
$views=2,3,4,6,9,12,15,18,21,25,29,33,37,41,42,43,44,44,45,45,46,46,47,47,48,48
try {
  $frames=[ordered]@{}
  for($i=0;$i -lt $views.Count;$i++){
    $n=$views[$i]
    $r=$atlas."$n"
    $cell=[array]::IndexOf($views,$n)
    $x=($cell%5)*768
    $y=[int][Math]::Floor($cell/5)*768
    if($cell -eq $i){
      $rect=[Drawing.Rectangle]::new($x,$y,768,768)
      $g.DrawImage($src,$rect,$r.x,$r.y,768,768,[Drawing.GraphicsUnit]::Pixel)
    }
    $frames["$i"]=@{sourceFrame=$n;x=$x;y=$y;w=768;h=768}
  }
  $dest.Save("$root/Trimmed/FrontAirRecoil.png",[Drawing.Imaging.ImageFormat]::Png)
  $json=@{frames=$frames;meta=@{image='FrontAirRecoil.png';fps=30}}|ConvertTo-Json -Depth 5
  [IO.File]::WriteAllText("$root/Trimmed/FrontAirRecoil.json",$json)
} finally {$g.Dispose();$dest.Dispose();$src.Dispose()}
