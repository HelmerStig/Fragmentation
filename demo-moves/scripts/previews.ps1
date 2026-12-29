param([string[]]$Moves,[ValidateSet('KKK','Slave','Nazy')][string]$Character='KKK')
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Drawing
$dest=Join-Path $PSScriptRoot "../assets/previews/$Character"
New-Item -ItemType Directory -Force $dest | Out-Null
foreach($file in Get-ChildItem "$PSScriptRoot/../../$Character/Trimmed" -Filter '*.png'){
 if($Moves -and $file.BaseName -notin $Moves){continue}
 $target=Join-Path $dest $file.Name
 if((Test-Path $target) -and (Get-Item $target).LastWriteTimeUtc -gt $file.LastWriteTimeUtc){continue}
 $src=[Drawing.Bitmap]::new($file.FullName)
 try{
  # 768 -> 256 px per cell, retaining the original grid and alpha.
  $out=[Drawing.Bitmap]::new([int]($src.Width/3),[int]($src.Height/3))
  $g=[Drawing.Graphics]::FromImage($out)
  try{
   $g.CompositingMode=[Drawing.Drawing2D.CompositingMode]::SourceCopy
   $g.InterpolationMode=[Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
   $g.PixelOffsetMode=[Drawing.Drawing2D.PixelOffsetMode]::Half
   $g.DrawImage($src,0,0,$out.Width,$out.Height)
   $out.Save($target,[Drawing.Imaging.ImageFormat]::Png)
  }finally{$g.Dispose();$out.Dispose()}
 }finally{$src.Dispose()}
}
