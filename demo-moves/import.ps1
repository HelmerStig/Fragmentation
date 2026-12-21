param([string[]]$Moves)
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Drawing
function Clear-JumpBackground([Drawing.Bitmap]$sheet,$frames) {
 # Contours in 4x inspection coordinates, indexed from frame 1.
 $paths=@{
  9='98,261 160,231 234,180 261,182 272,216 274,256 251,287 208,276 168,278'
  10='56,246 173,183 228,135 265,176 259,235 207,226 156,251'
  28='225,197 321,178 228,229'
  29='225,198 329,176 228,234'
  30='224,201 334,191 300,211 229,245'
 }
 foreach($n in $paths.Keys){
  $r=$frames[[string]($n-1)]
  $ox,$oy=if($n -lt 11){346,163}else{312,443}
  $poly=[Drawing.Drawing2D.GraphicsPath]::new()
  $poly.AddPolygon([Drawing.PointF[]]@($paths[$n].Split(' ') | ForEach-Object {
   $u,$v=$_.Split(',')
   [Drawing.PointF]::new($ox+$u/4,$oy+$v/4)
  }))
  $box=$poly.GetBounds()
  for($x=[int]$box.Left-2;$x -le $box.Right+2;$x++){
   for($y=[int]$box.Top-2;$y -le $box.Bottom+2;$y++){
    $p=$sheet.GetPixel($r.x+$x,$r.y+$y)
    $coverage=0
    foreach($dx in .25,.75){foreach($dy in .25,.75){
     if($poly.IsVisible([float]($x+$dx),[float]($y+$dy))){$coverage++}
    }}
    if($coverage -and $p.G -gt 85){
     $alpha=[int]($p.A*(1-$coverage/4))
     $sheet.SetPixel($r.x+$x,$r.y+$y,[Drawing.Color]::FromArgb($alpha,$p))
    }
   }
  }
  $poly.Dispose()
 }
}
$root=Join-Path $PSScriptRoot '../KKK'
$dest=Join-Path $root 'Trimmed'
New-Item -ItemType Directory -Force $dest | Out-Null
$settings=Get-Content "$root/AutoSprite/selection.json" -Raw | ConvertFrom-Json
foreach($name in $settings.PSObject.Properties.Name){
 if($Moves -and $name -notin $Moves){continue}
 $sel=$settings.$name
 $a=Get-Content "$root/AutoSprite/$name.json" -Raw | ConvertFrom-Json
 $src=[Drawing.Bitmap]::new((Resolve-Path "$root/AutoSprite/$name.png").Path)
 $start=[int]$sel.loopStart
 $last=if($null -eq $sel.loopEnd){$sel.frameCount-1}else{$sel.loopEnd}
 $count=$last-$start+1
 $cols=[int][Math]::Ceiling([Math]::Sqrt($count))
 $size=768
 $img=[Drawing.Bitmap]::new(($cols*$size),([int][Math]::Ceiling($count/$cols)*$size))
 $g=[Drawing.Graphics]::FromImage($img)
 $g.CompositingMode=[Drawing.Drawing2D.CompositingMode]::SourceCopy
 $g.InterpolationMode=[Drawing.Drawing2D.InterpolationMode]::NearestNeighbor
 $g.PixelOffsetMode=[Drawing.Drawing2D.PixelOffsetMode]::Half
 $frames=[ordered]@{}
 foreach($i in 0..($count-1)){
  $key=[string]($i+$start)
  $r=$a.frames.$key
  if($r.frame){$r=$r.frame}
  if($r.w -ne $size -or $r.h -ne $size){throw "Unexpected cell $name $key"}
  $x=($i%$cols)*$size;$y=[int][math]::Floor($i/$cols)*$size
  $dy=0
  if($name -in 'SweepKnockdown','Grounded','WakeUp'){
   # Keep native proportions. Align the floor independently of the pose.
   $bottom=$r.trim.y+$r.trim.h
   $lift=0
   if($name -eq 'SweepKnockdown' -and $i -gt 10 -and $i -lt 31){
    $lift=[int](46*[Math]::Sin([Math]::PI*($i-10)/21))
   }
   $dy=617-$lift-$bottom
  }
  if($name -eq 'Jump'){
   $rect=[Drawing.Rectangle]::new($r.x,$r.y,$size,$size)
   $d=$src.LockBits($rect,1,[Drawing.Imaging.PixelFormat]::Format32bppArgb)
   try{
    :scan foreach($row in 0..500){for($col=0;$col -lt $size;$col++){
     if([Runtime.InteropServices.Marshal]::ReadByte($d.Scan0,($row*$d.Stride+$col*4+3)) -gt 15){$dy=151-$row;break scan}
    }}
   } finally {$src.UnlockBits($d)}
  }
  $top=[Math]::Max(0,-$dy);$h=$size-[Math]::Abs($dy)
  $g.DrawImage($src,[Drawing.Rectangle]::new($x,($y+$top+$dy),$size,$h),[Drawing.Rectangle]::new($r.x,($r.y+$top),$size,$h),[Drawing.GraphicsUnit]::Pixel)
  $frames["$i"]=@{x=$x;y=$y;w=$size;h=$size;sourceFrame=$i+$start;offsetY=$dy}
 }
 $g.Dispose();$src.Dispose()
 if($name -eq 'Jump' -and (Get-FileHash "$root/AutoSprite/Jump.png").Hash -eq '593E8BB75F12B522BB907384172D23D7050D3CBDB67D25A2122BCA9CE5447930'){
  Clear-JumpBackground $img $frames
 }
 $img.Save("$dest/$name.png",[Drawing.Imaging.ImageFormat]::Png)
 $fps=if($a.meta.fps){$a.meta.fps}else{24}
 $fps*=$sel.speedMultiplier
 $meta=@{image="$name.png";fps=$fps;duration_s=$count/$fps;size=@{w=$img.Width;h=$img.Height};frame_size=@{w=$size;h=$size};pivot=@{x=0.4974;y=0.8034}}
 $img.Dispose()
 [IO.File]::WriteAllText("$dest/$name.json",(@{frames=$frames;meta=$meta}|ConvertTo-Json -Depth 8))
}
node "$PSScriptRoot/build.cjs"
