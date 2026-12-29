param([ValidateSet('Slave','KKK','Nazy')][string]$Character='Slave')
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Drawing
$root=Join-Path $PSScriptRoot "../$Character"
$atlas=(Get-Content "$root/AutoSprite/Guard360.json" -Raw | ConvertFrom-Json).frames
$src=[Drawing.Bitmap]::FromFile("$root/AutoSprite/Guard360.png")
$dest=[Drawing.Bitmap]::new(3072,3072)
$g=[Drawing.Graphics]::FromImage($dest)
$g.CompositingMode=[Drawing.Drawing2D.CompositingMode]::SourceCopy
# Hand-picked views, starting at the front and turning toward screen left.
if($Character -eq 'KKK'){
  $views=9,11,13,15,18,21,24,27,31,34,36,38,41,43,46,5
  $referenceHeight=3.02*466
}elseif($Character -eq 'Nazy'){
  $views=39,37,35,33,31,29,27,24,20,16,14,12,10,7,0,41
  $referenceHeight=3.11*484
}else{
  $views=13,15,16,17,19,22,23,25,28,30,32,34,37,39,41,11
  $referenceHeight=3.11*483
}
try {
  $frames=for($i=0;$i -lt $views.Count;$i++){
    $n=$views[$i]
    $r=$atlas."$n"
    $x=($i%4)*768
    $y=[int][Math]::Floor($i/4)*768
    $rect=[Drawing.Rectangle]::new($x,$y,768,768)
    $g.DrawImage($src,$rect,$r.x,$r.y,768,768,[Drawing.GraphicsUnit]::Pixel)
    $foot=$r.trim.y+$r.trim.h
    [ordered]@{angle=$i*22.5;sourceFrame=$n;x=$x;y=$y;w=768;h=768
      uv=@(($x/3072),($y/3072),(($x+768)/3072),(($y+768)/3072))
      foot=(1-$foot/768);height=($referenceHeight/$r.trim.h)}
  }
  $dest.Save("$root/Trimmed/Guard360.png",[Drawing.Imaging.ImageFormat]::Png)
  $json=@{frames=$frames;image='Guard360.png'}|ConvertTo-Json -Depth 5
  [IO.File]::WriteAllText("$root/Trimmed/Guard360.json",$json)
} finally {$g.Dispose();$dest.Dispose();$src.Dispose()}
