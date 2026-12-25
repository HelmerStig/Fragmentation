$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Drawing
function Export-ActionSheet($character,$move,$indices){
  $root=Join-Path $PSScriptRoot "../$character"
  $atlas=(Get-Content "$root/AutoSprite/$move.json" -Raw | ConvertFrom-Json).frames
  $src=[Drawing.Bitmap]::FromFile("$root/AutoSprite/$move.png")
  $dest=[Drawing.Bitmap]::new(3840,([int][Math]::Ceiling($indices.Count/5)*768))
  $g=[Drawing.Graphics]::FromImage($dest)
  $g.CompositingMode=[Drawing.Drawing2D.CompositingMode]::SourceCopy
  try {
    $frames=[ordered]@{}
    for($i=0;$i -lt $indices.Count;$i++){
      $n=$indices[$i]
      $r=$atlas."$n"
      $x=($i%5)*768
      $y=[int][Math]::Floor($i/5)*768
      $g.DrawImage($src,[Drawing.Rectangle]::new($x,$y,768,768),$r.x,$r.y,768,768,[Drawing.GraphicsUnit]::Pixel)
      $frames["$i"]=@{sourceFrame=$n;x=$x;y=$y;w=768;h=768}
    }
    $dest.Save("$root/Trimmed/$move.png",[Drawing.Imaging.ImageFormat]::Png)
    [IO.File]::WriteAllText("$root/Trimmed/$move.json",(@{frames=$frames;meta=@{image="$move.png";fps=30}}|ConvertTo-Json -Depth 5))
  }finally{$g.Dispose();$dest.Dispose();$src.Dispose()}
}
Export-ActionSheet Slave UnchainedHaul @(12,16,20,24,26,27,28,29,30,31,32,33,34,35,36,37,39,41,44,48)
Export-ActionSheet KKK UnchainedDrag @(0,3,7,10,12,14,16,17,18,19,20,21,22,23,24,26,29,33,39,48)
Export-ActionSheet Slave UnchainedBody @(0,0,1,1,2,3,4,5,6,7,8,10,13,16,20)
Export-ActionSheet KKK UnchainedGut @(0,1,2,3,4,5,6,7,8,9,10,11,13,16,20)
foreach($character in 'Slave','KKK'){
  & "$PSScriptRoot/../demo-moves/scripts/previews.ps1" -Moves @('UnchainedHaul','UnchainedBody','UnchainedDrag','UnchainedGut') -Character $character
}
