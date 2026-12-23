$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Drawing
# One compact atlas for the two alternate camera angles. Skip clipped chain tips.
$sets=[ordered]@{
  Pull=@(0,6,12,17,22,26,29,31,33,35,36,37,38,39,41,43)
  Uppercut=@(0,4,6,8,9,10,11,12,13,26,28,30,32,36,42,49)
}
$sheet=[Drawing.Bitmap]::new(4096,2048)
$g=[Drawing.Graphics]::FromImage($sheet)
$g.InterpolationMode=[Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$g.PixelOffsetMode=[Drawing.Drawing2D.PixelOffsetMode]::Half
$i=0
try{
  foreach($name in $sets.Keys){
    $src=Join-Path $PSScriptRoot "../Slave/AutoSprite/Unchained$name"
    $meta=Get-Content "$src.json" -Raw | ConvertFrom-Json
    $img=[Drawing.Bitmap]::new((Resolve-Path "$src.png").Path)
    try{
      foreach($n in $sets[$name]){
        $f=$meta.frames."$n"
        if($f.w -ne 768 -or $f.h -ne 768){throw "Missing or invalid frame $name $n"}
        $dst=[Drawing.Rectangle]::new(($i%8*512),([int][math]::Floor($i/8)*512),512,512)
        $g.DrawImage($img,$dst,[Drawing.Rectangle]::new($f.x,$f.y,768,768),[Drawing.GraphicsUnit]::Pixel)
        $i++
      }
    }finally{$img.Dispose()}
  }
  $sheet.Save("$PSScriptRoot/assets/unchained-angles.png",[Drawing.Imaging.ImageFormat]::Png)
}finally{$g.Dispose();$sheet.Dispose()}
