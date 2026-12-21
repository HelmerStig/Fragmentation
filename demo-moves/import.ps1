param([string[]]$Moves,[ValidateSet('KKK','Slave')][string]$Character='KKK')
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
$root=Join-Path $PSScriptRoot "../$Character"
$dest=Join-Path $root 'Trimmed'
New-Item -ItemType Directory -Force $dest | Out-Null
$settings=Get-Content "$root/AutoSprite/selection.json" -Raw | ConvertFrom-Json
foreach($name in $settings.PSObject.Properties.Name){
 if($Moves -and $name -notin $Moves){continue}
 $sel=$settings.$name
 $base=if($sel.source){$sel.source}else{$name}
 $a=Get-Content "$root/AutoSprite/$base.json" -Raw | ConvertFrom-Json
 $src=[Drawing.Bitmap]::new((Resolve-Path "$root/AutoSprite/$base.png").Path)
 $start=[int]$sel.loopStart
 $last=if($null -eq $sel.loopEnd){$sel.frameCount-1}else{$sel.loopEnd}
 $count=$last-$start+1
 if($sel.sequence){$count=$sel.sequence.Count}
 $prefix=0
 if($sel.windup){
  $prefix=$sel.windup.count
  $count+=$prefix
  $windupPath=Join-Path "$root/AutoSprite" $sel.windup.source
  $windupAtlas=Get-Content "$windupPath.json" -Raw | ConvertFrom-Json
  $windupSheet=[Drawing.Bitmap]::new((Resolve-Path "$windupPath.png").Path)
 }
 $cols=[int][Math]::Ceiling([Math]::Sqrt($count))
 $size=768
 $img=[Drawing.Bitmap]::new(($cols*$size),([int][Math]::Ceiling($count/$cols)*$size))
 $g=[Drawing.Graphics]::FromImage($img)
 $g.CompositingMode=[Drawing.Drawing2D.CompositingMode]::SourceCopy
 $g.InterpolationMode=[Drawing.Drawing2D.InterpolationMode]::NearestNeighbor
 $g.PixelOffsetMode=[Drawing.Drawing2D.PixelOffsetMode]::Half
 $frames=[ordered]@{}
 foreach($i in 0..($count-1)){
  $sheet=$src
  if($i -lt $prefix){
   $sheet=$windupSheet
   $sourceIndex=$sel.windup.start+$i
   $key=[string]$sourceIndex
   $r=$windupAtlas.frames.$key
  }else{
   $sourceIndex=if($sel.sequence){$sel.sequence[$i-$prefix]}else{$i-$prefix+$start}
   $key=[string]$sourceIndex
   $r=$a.frames.$key
  }
  if($r.frame){$r=$r.frame}
  if($r.w -ne $size -or $r.h -ne $size){throw "Unexpected cell $name $key"}
  $x=($i%$cols)*$size;$y=[int][math]::Floor($i/$cols)*$size
  $dy=0
  $dx=0
  if($Character -eq 'Slave' -and $name -in 'Idle','WalkForward'){
   $dx=382-[int]($a.meta.pivot.x*$size)
   $dy=if($name -eq 'WalkForward'){617-$r.trim.y-$r.trim.h}else{617-[int]($a.meta.pivot.y*$size)}
  }
  # Use the same vertical offset as the source Jump Apex pose (Jump frame 21).
  if($name -match '^Jumping.*(Punch|Kick)$'){$dy=140}
  if($name -match '^(Standing|Crouching).*(Punch|Kick)$'){$dy=617-$r.trim.y-$r.trim.h}
  if($name -in 'Intro','TimeOver'){
   $dy=617-$r.trim.y-$r.trim.h
   if($name -eq 'Intro'){
    # Translate the two marching steps, stopping in the Idle cell position.
    $t=[Math]::Min(1.0,$sourceIndex/34.0)
    $dx=[int](-224*(1-$t*$t*(3-2*$t)))
   }
  }
  if($name -in 'DashForward','DashBackward','JumpForward','JumpBackward'){
   $dx=382-[int]($r.trim.x+$r.trim.w/2)
   $dy=if($name.StartsWith('Jump')){151-$r.trim.y}else{617-$r.trim.y-$r.trim.h}
  }
  if($name -eq 'AirHurt'){
   # Match Jump's hood anchor, then ease onto the Grounded baseline.
   $t=[Math]::Min(1.0,$sourceIndex/26.0)
   $dy=[int](140+16*$t-54*[Math]::Sin([Math]::PI*$t))
   if($sourceIndex -ge 26){$dy=617-$r.trim.y-$r.trim.h}
  }
  if($name -in 'SweepKnockdown','Grounded','WakeUp','HeavyKnockback','KO'){
   # Keep native proportions. Align the floor independently of the pose.
   $bottom=$r.trim.y+$r.trim.h
   $lift=0
   if($name -eq 'HeavyKnockback' -and $i -gt 17 -and $i -lt 35){
    $lift=[int](78*[Math]::Sin([Math]::PI*($i-17)/18))
   }
   if($name -eq 'KO' -and $i -gt 39 -and $i -lt 45){
    $lift=[int](12*[Math]::Sin([Math]::PI*($i-40)/5))
   }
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
  $left=[Math]::Max(0,-$dx);$w=$size-[Math]::Abs($dx)
  $g.DrawImage($sheet,[Drawing.Rectangle]::new(($x+$left+$dx),($y+$top+$dy),$w,$h),[Drawing.Rectangle]::new(($r.x+$left),($r.y+$top),$w,$h),[Drawing.GraphicsUnit]::Pixel)
  $frames["$i"]=@{x=$x;y=$y;w=$size;h=$size;sourceFrame=$sourceIndex;offsetY=$dy}
  if($prefix){$frames["$i"].source=if($i -lt $prefix){$sel.windup.source}else{$base}}
  if($dx){$frames["$i"].offsetX=$dx}
 }
 $g.Dispose();$src.Dispose()
 $chainSources=@{
  Idle='54A7D0B75D4A850CF8D589A86E72D3B5BE1F1B6EEE0C830DDC29D12B25EB8B5D'
  WalkForward='DC0D549075D4C236AD2EA293E01D4F728EDF15B963AEF6726D51B9D1506B518B'
 }
 if($Character -eq 'Slave' -and $chainSources[$name] -and (Get-FileHash "$root/AutoSprite/$base.png").Hash -eq $chainSources[$name]){
  if(-not ('ChainAlpha' -as [type])){Add-Type -Path "$PSScriptRoot/chain-alpha.cs" -ReferencedAssemblies System.Drawing}
  $cleared=0
  foreach($cell in $frames.Values){$cleared+=[ChainAlpha]::Clean($img,$cell.x,$cell.y,($name -eq 'WalkForward'))}
  Write-Output "Chain background pixels cleared: $cleared"
 }
 # Remove the neutral grey trail from the four swing frames. The robe is warm ivory.
 if($name -eq 'JumpingHeavyPunch' -and $sel.id -eq 'cmxxlnqmt006kg5b5l5dbxdqh'){
  foreach($cell in $frames.Values){
   if($cell.sourceFrame -notin 14,15,16,17){continue}
   for($yy=0;$yy -lt 460;$yy++){
    # Keep the lower folds of the robe to the left of the fist.
    $edge=if($yy -gt 285){455}else{370}
    for($xx=620;$xx -ge $edge;$xx--){
     $px=$cell.x+$xx; $py=$cell.y+$cell.offsetY+$yy
     $color=$img.GetPixel($px,$py)
     if(!$color.A){continue}
     if($yy -gt 25 -and $color.A -gt 35 -and ($color.G -lt 70 -or $color.R-$color.B -ge 19)){continue}
     $img.SetPixel($px,$py,[Drawing.Color]::Transparent)
    }
   }
   # Discard thin detached remnants outside the silhouette.
   for($yy=25;$yy -lt 460;$yy++){
    for($xx=620;$xx -ge 370;$xx--){
     $px=$cell.x+$xx; $py=$cell.y+$cell.offsetY+$yy
     if(!$img.GetPixel($px,$py).A){continue}
     if($img.GetPixel(($px-3),$py).A -or $img.GetPixel(($px-1),($py-3)).A -or $img.GetPixel(($px-1),($py+3)).A){continue}
     $img.SetPixel($px,$py,[Drawing.Color]::Transparent)
    }
   }
  }
 }
 if($prefix){$windupSheet.Dispose()}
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
& "$PSScriptRoot/previews.ps1" -Moves $Moves -Character $Character
node "$PSScriptRoot/build.cjs"
