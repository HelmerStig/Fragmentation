param([string[]]$Moves,[ValidateSet('KKK','Slave','Nazy')][string]$Character='KKK')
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
$root=Join-Path $PSScriptRoot "../../$Character"
$dest=Join-Path $root 'Trimmed'
New-Item -ItemType Directory -Force $dest | Out-Null
$settings=Get-Content "$root/AutoSprite/selection.json" -Raw | ConvertFrom-Json
foreach($name in $settings.PSObject.Properties.Name){
 if($Character -eq 'Nazy' -and $name -eq 'Guard360'){continue} # baked by demo-stages/bake-turn.ps1
 if($Moves -and $name -notin $Moves){continue}
 $sel=$settings.$name
 if($Character -eq 'Nazy'){
  # Single strikes, excluding baked impact flashes and trailing sparks (zero-based).
  $clean=@{
   # Skip the baked impact ring and hold the last clean pose during the crop swings.
   'cmya5fyfh00bsj3c0p07sy3tg'=(0..34)+(39..55)
   'cmya5g5ir0050jhpwpj146lbp'=(0..33)+(@(33)*6)+(41..55)
   'cmya5fhcv00b5j3c0svrwln3j'=(0..11)+(16..55)
   'cmya5fwok00boj3c0wf5mkmfk'=(0..5)+(10..55)
   'cmya5g65v003o5huxcn53pkgg'=(0..5)+(8..19)+(22..27)+(30..55)
   'cmya33ogl0002xdkqrgxub9s5'=(0..18)+(29..38)+(40..55)
   # Hold clean aim while the procedural jet is active.
   'cmya24i4f002jha7plop8o05l'=(0..15)+(@(16)*16)+(35..55)
   'cmya24g21000aepqdodawvbuw'=(0..10)+(33..35)+(@(36)*22)+(37..55)
   'cmya249sm0006epqd1odxqqi4'=(0..11)+(21..25)+(@(30)*34)+(40..55)
   'cmya1c6d8000pv2kzh9ydaeyf'=(0..6)+(8..14)+(17..55)
   # Draw flash and smoke in the preview, keeping the clean recoil.
   'cmya0rs96000m5n3yo9vuwj7w'=(0..28)+(34..55)
   'cmya01g120012qg09efyewpgv'=(3..20)
   # Clean grip and kick. Skip generated flashes and the stretched tunic.
   'cmy9zt46s005zlaqucscjx0xz'=@(0,3,7,17,18)+(23..44)
   'cmy9zt659004du4ts39xvok9w'=(29..43)+(53..55)
   'cmy9zmp3w00ajn2w5khxc8ehu'=(2..11)+@(12,17,28,33)+(34..47)
   # Air attacks start and end at the tucked apex. Exclude sparks and clipped wind-ups.
   'cmy97xlj1005510jy8sav1uv6'=@(0,9,10,11,12,23,24,25,24,23,13,12,11,10,9,8,7,6,5,0)
   'cmy9zam1w0120tbby198ze5xg'=@(0,9,10,11,12,13,14,15,16,17,42,43,44,45,46,47,48,49,50,55)
   'cmy97xq960004w91letuzlojj'=(9..18)+(22..26)+(35..46)
   'cmy97yirf0027w91lubqs1iue'=(2..11)+(19..24)+(25..42)
   'cmy97xj0q004q10jy17s2zwd7'=@(3,6,8,9,10,11,20,26,27,28,29,30,31,32,34,36,39)
   'cmy97xvgp0009w91lccphxk68'=@(0,3,4,5,6,7,8,9,10,11,28,29,28,29,30,31,32,33,34,35,36,37,38,39,40,41)
   'cmy92dqsc0019sbukqhydxe68'=@(0,8,10,11,15,20,30,36,39,40,41,42,43,44,45,46,48,50,55)
   'cmy92ddjd0006nn6d7x1q5sze'=@(0,2,3,4,43,42,15,18,21,24,29,39,40,41,42,43,44,45,46,47,48,49,50,55)
   'cmy92d15a00cjd9yec8bua1r7'=@(0,2,3,10,11,12,16,24,30,40,43,44,45,46,47,48,49,55)
   'cmy91twpo00esp8sd76xmgmpu'=(3..11)+(14..24)
   'cmy91u2jw00ajgjib9is635sp'=(2..13)+(18..21)+(24..42)
   'cmy8zmn7d00dov06px5f4u3hf'=(1..27)
   'cmy8zm3s10008k01en98mf5xt'=(8..26)+(43..51)
   'cmy91thug00a5gjibwoagm83o'=(2..10)+@(14,15,14,10,9,8,7,6,5,4,3,2,0)
   'cmy91tl2100eep8sdwga2pzd3'=(0..44)
   'cmy8zwwct0009o19r1cnt44tk'=(20..49)
   'cmy90t6nb005mp8sdf6jzuj0y'=(26..33)+(37..48)
   'cmy90t6dh005ip8sd3mq61tzb'=(0..23)+(31..55)
   'cmy90t7dq0061p8sdou9318yn'=(0..27)+(34..55)
   'cmy90t6z7005xp8sdjs724c6n'=(0..17)+(24..55)
   # One frame per tick. Skip the spark and smoke on source frames 14-18.
   'cmy91il83000eeqpvlurbmrqf'=@(2,4,5,7,13,22,32,34,35,36,37,38,39,40,41,43)
   # Rear leg kick, five startup ticks, two active and nine recovery.
   'cmy91mg8700awvozp1nlk2y5s'=@(2,8,10,13,16,19,25,29,30,31,32,33,34,36,38,41)
   'cmy90t8u7000cd9yeiqvv9bg8'=(0..13)+@(18)+(24..55)
  }
  if($clean.ContainsKey($sel.id)){$sel | Add-Member -Force NoteProperty sequence $clean[$sel.id]}
 }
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
  $windupPath=if($sel.windup.trimmed){Join-Path $dest $sel.windup.source}else{Join-Path "$root/AutoSprite" $sel.windup.source}
  $windupAtlas=Get-Content "$windupPath.json" -Raw | ConvertFrom-Json
  $windupSheet=[Drawing.Bitmap]::new((Resolve-Path "$windupPath.png").Path)
 }
 $cols=[int][Math]::Ceiling([Math]::Sqrt($count))
 $size=768
 $whip=$Character -eq 'Slave' -and $name -in 'StandingHeavyPunch','CrouchingHeavyPunch'
 $cellWidth=if($whip){1152}else{$size}
 $img=[Drawing.Bitmap]::new(($cols*$cellWidth),([int][Math]::Ceiling($count/$cols)*$size))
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
  $x=($i%$cols)*$cellWidth;$y=[int][math]::Floor($i/$cols)*$size
  $dy=0
  $dx=0
  if($name -eq 'GrabbedByNeck' -and $Character -in 'Nazy','KKK'){
   $dy=617-$r.trim.y-$r.trim.h
  }
  if($Character -eq 'Nazy' -and $name -in 'DriveImpact','FrontThrow','BackThrow','FinalWarning','ToxicCurtain','HellsBreath','HellsBreathMedium','HellsBreathHeavy','FiringSquad','ToxicDominion','DominionCast','DominionBash','DominionShoulder','TotalWar','TotalWarCap'){
   $dy=617-$r.trim.y-$r.trim.h
  }
  if($Character -eq 'Nazy' -and $name -in 'Idle','WalkForward','Crouch','Block','CrouchBlock','HurtHigh','HurtMedium','HurtLow','HurtCrouched','Dizzy','Intro','TimeOver','Victory01','Victory02','Victory03'){
   $dx=382-[int]($a.meta.pivot.x*$size)
   $dy=617-$r.trim.y-$r.trim.h
  }
  if($Character -eq 'Slave' -and $name -in 'Idle','WalkForward','Crouch','Jump','Block','CrouchBlock','HurtHigh','HurtMedium','HurtLow','HurtCrouched'){
   $dx=382-[int]($a.meta.pivot.x*$size)
   # The saved low guard uses the original Crouch canvas, with a new estimated pivot.
   if($name -in 'CrouchBlock','HurtCrouched'){$dx=-20}
   $dy=617-$r.trim.y-$r.trim.h
   # Anchor the rear boot instead of following the lowest moving chain link.
   if($name -eq 'HurtCrouched'){$dy=-1}
   if($name -eq 'Jump' -and $sourceIndex -ge 10 -and $sourceIndex -le 34){
    # Top of the head in the central band, ignoring chain tips and scarf.
    $head=@(46,37,29,25,21,19,16,15,14,13,13,13,13,14,16,17,19,21,24,27,31,34,39,39,42)
    $dy=134-$head[$sourceIndex-10]
   }
  }
  # Match the character's original Jump Apex pose.
  if($name -match '^Jumping.*(Punch|Kick)$'){
   if($Character -eq 'Nazy'){
    $dy=133-$r.trim.y
   }elseif($Character -eq 'Slave'){
    $dx=[Math]::Max(-20,1-[int]$r.trim.x)
    $dy=134-$sel.headY[$i]
   }else{$dy=140}
  }
  if($name -match '^(Standing|Crouching).*(Punch|Kick)$'){$dy=617-$r.trim.y-$r.trim.h}
  if($Character -eq 'Slave' -and $name -match '^(Standing|Crouching).*(Punch|Kick)$'){$dx=-20}
  # Loose links can dip below the boot baseline during the wind-up.
  if($Character -eq 'Slave' -and $name -like 'Crouching*Punch'){$dy=0}
  if($Character -eq 'Slave' -and $name -in 'Dizzy','Intro','TimeOver','Victory01','Victory02','Victory03'){
   # Slave performs his intro in place, unlike KKK's walking entrance.
   $dx=-20
   $dy=617-$r.trim.y-$r.trim.h
  }elseif($Character -eq 'Nazy' -and $name -eq 'Intro'){
   # Fixed stance. Match the final boots to Idle without KKK's marching offset.
   $dx=-20
  }elseif($Character -eq 'KKK' -and $name -in 'Intro','TimeOver'){
   $dy=617-$r.trim.y-$r.trim.h
   if($name -eq 'Intro'){
    # Translate the two marching steps, stopping in the Idle cell position.
    $t=[Math]::Min(1.0,$sourceIndex/34.0)
    $dx=[int](-224*(1-$t*$t*(3-2*$t)))
   }
  }
  if($Character -eq 'Slave' -and $name -in 'JumpForward','JumpBackward'){
   $dx=-20
   $dy=617-$r.trim.y-$r.trim.h
   # Anchor the crown, ignoring swinging chain tips above the head.
   if($name -eq 'JumpForward' -and $sourceIndex -ge 7 -and $sourceIndex -le 23){
    $head=@(106,96,89,72,68,61,60,61,62,69,74,85,95,103,116,141,164)
    $dy=134-$head[$sourceIndex-7]
   }
   if($name -eq 'JumpBackward' -and $sourceIndex -ge 6 -and $sourceIndex -le 35){
    $head=@(112,114,114,111,107,103,99,97,94,93,91,91,91,92,94,96,100,103,107,110,117,121,128,133,141,147,157,165,178,186)
    $dy=134-$head[$sourceIndex-6]
   }
  }elseif($Character -eq 'Slave' -and $name -in 'DashForward','DashBackward'){
   # Chain swing changes the bounding box independently of the stance.
   $dx=[Math]::Max(-20,1-[int]$r.trim.x)
   $dy=617-$r.trim.y-$r.trim.h
  }elseif($Character -eq 'Nazy' -and $name -in 'Jump','JumpForward','JumpBackward'){
   # Keep the cap on the Idle crown line (617 - 484) throughout each jump.
   $dx=382-[int]($a.meta.pivot.x*$size)
   $dy=133-$r.trim.y
  }elseif($name -in 'DashForward','DashBackward','JumpForward','JumpBackward'){
   $dx=382-[int]($r.trim.x+$r.trim.w/2)
   $dy=if($name.StartsWith('Jump')){151-$r.trim.y}else{617-$r.trim.y-$r.trim.h}
  }
  if($Character -eq 'Nazy' -and $i -lt $prefix){
   $dx=382-[int]($windupAtlas.meta.pivot.x*$size)
   $dy=617-$r.trim.y-$r.trim.h
   if($name -eq 'AirHurt'){$dy=133-$r.trim.y}
  }elseif($Character -eq 'Nazy' -and $name -eq 'AirHurt'){
   # Carry the jump height into recoil and ease down to floor contact.
   $t=[Math]::Min(1.0,($sourceIndex-7)/29.0)
   $dy=617-$r.trim.y-$r.trim.h-[int](43*(1-$t*$t))
   $dy=[Math]::Max($dy,1-$r.trim.y)
  }elseif($name -eq 'AirHurt' -and $Character -eq 'Slave'){
   $dx=-20
   $offsets=@(120,120,121,127,116,112,108,104,97,96,94,92,87,81,73,62,50,35,15,0,-12)
   $dy=if($i -lt $offsets.Count){$offsets[$i]}else{617-$r.trim.y-$r.trim.h}
  }elseif($name -eq 'AirHurt'){
   # Match Jump's hood anchor, then ease onto the Grounded baseline.
   $t=[Math]::Min(1.0,$sourceIndex/26.0)
   $dy=[int](140+16*$t-54*[Math]::Sin([Math]::PI*$t))
   if($sourceIndex -ge 26){$dy=617-$r.trim.y-$r.trim.h}
  }
  if($name -in 'SweepKnockdown','Grounded','WakeUp','HeavyKnockback','KO'){
   # Keep native proportions. Align the floor independently of the pose.
   $bottom=$r.trim.y+$r.trim.h
   if($Character -eq 'Slave'){$dx=-20}
   $lift=0
   if($Character -eq 'Slave' -and $name -eq 'HeavyKnockback'){
    # Preserve the airborne arc in the source until the first contact.
    $lift=[Math]::Max(0,617-$bottom)
   }elseif($name -eq 'HeavyKnockback' -and $i -gt 17 -and $i -lt 35){
    $lift=[int](78*[Math]::Sin([Math]::PI*($i-17)/18))
   }
   if($name -eq 'KO' -and $Character -ne 'Nazy' -and $i -gt 39 -and $i -lt 45){
    $lift=[int](12*[Math]::Sin([Math]::PI*($i-40)/5))
   }
   if($name -eq 'SweepKnockdown' -and $i -gt 10 -and $i -lt 31){
    $lift=[int](46*[Math]::Sin([Math]::PI*($i-10)/21))
   }
   $dy=617-$lift-$bottom
  }
  if($Character -eq 'KKK' -and $name -eq 'Jump'){
   $rect=[Drawing.Rectangle]::new($r.x,$r.y,$size,$size)
   $d=$src.LockBits($rect,1,[Drawing.Imaging.PixelFormat]::Format32bppArgb)
   try{
    :scan foreach($row in 0..500){for($col=0;$col -lt $size;$col++){
     if([Runtime.InteropServices.Marshal]::ReadByte($d.Scan0,($row*$d.Stride+$col*4+3)) -gt 15){$dy=151-$row;break scan}
    }}
   } finally {$src.UnlockBits($d)}
  }
  if($name -eq 'JudgmentDay'){$dy=48}
  $top=[Math]::Max(0,-$dy);$h=$size-[Math]::Abs($dy)
  $left=[Math]::Max(0,-$dx);$w=$size-[Math]::Abs($dx)
  if($whip){$dx=172;$left=0;$w=$size}
  if($sel.id -eq 'cmxzxpj3b004u7uzxnivkny14' -and $sourceIndex -in 17,18,19,31){
   # Fit the trailing links below the boots, leaving room for the editor jump arc.
   $h=428
   $tail=($r.trim.y+$r.trim.h)-$h
   $g.DrawImage($sheet,[Drawing.Rectangle]::new(($x+$left+$dx),($y+$dy+$h),$w,180),[Drawing.Rectangle]::new(($r.x+$left),($r.y+$h),$w,$tail),[Drawing.GraphicsUnit]::Pixel)
  }
  $mirror=$Character -eq 'Nazy' -and $name -eq 'Grounded'
  if($mirror){
   $state=$g.Save()
   $g.TranslateTransform((2*$x+$cellWidth),0)
   $g.ScaleTransform(-1,1)
  }
  $g.DrawImage($sheet,[Drawing.Rectangle]::new(($x+$left+$dx),($y+$top+$dy),$w,$h),[Drawing.Rectangle]::new(($r.x+$left),($r.y+$top),$w,$h),[Drawing.GraphicsUnit]::Pixel)
  if($mirror){$g.Restore($state)}
  $frames["$i"]=@{x=$x;y=$y;w=$cellWidth;h=$size;sourceFrame=$sourceIndex;offsetY=$dy}
  if($prefix){$frames["$i"].source=if($i -lt $prefix){$sel.windup.source}else{$base}}
  if($dx){$frames["$i"].offsetX=$dx}
 }
 if($Character -eq 'Slave' -and $name -eq 'AirHurt' -and (Get-FileHash "$root/AutoSprite/AirHurt.png").Hash -eq 'F06679E3DA3BEA648FB2DB48DB214E95EF331052A593FB711911AD3C8173DB0E'){
  if(-not ('ChainAlpha' -as [type])){Add-Type -Path "$PSScriptRoot/chain-alpha.cs" -ReferencedAssemblies System.Drawing}
  foreach($cell in $frames.Values){
   [ChainAlpha]::RestoreLinks($g,($cell.x+$cell.offsetX),($cell.y+$cell.offsetY),$cell.sourceFrame)
  }
 }
 if($whip -and (Get-FileHash "$root/AutoSprite/$base.png").Hash -eq '1C90533B0A6C3BCC2147DB72656D0A84E44BB4B71651AF130296A340C1A66226'){
  if(-not ('ChainAlpha' -as [type])){Add-Type -Path "$PSScriptRoot/chain-alpha.cs" -ReferencedAssemblies System.Drawing}
  foreach($cell in $frames.Values){
   [ChainAlpha]::WhipTip($g,($cell.x+$cell.offsetX),($cell.y+$cell.offsetY),$cell.sourceFrame)
  }
 }
 if($whip -and $name -eq 'CrouchingHeavyPunch' -and (Get-FileHash "$root/AutoSprite/$base.png").Hash -eq '14E38D0F0F8A99AD38C5E0C7A237D62C9C70237333E25B1A624D9654FDAB8EC2'){
  if(-not ('ChainAlpha' -as [type])){Add-Type -Path "$PSScriptRoot/chain-alpha.cs" -ReferencedAssemblies System.Drawing}
  foreach($cell in $frames.Values){
   [ChainAlpha]::LowWhipTip($g,($cell.x+$cell.offsetX),($cell.y+$cell.offsetY),$cell.sourceFrame)
  }
 }
 if($sel.id -eq 'cmxzxpj3b004u7uzxnivkny14'){
  if(-not ('ChainAlpha' -as [type])){Add-Type -Path "$PSScriptRoot/chain-alpha.cs" -ReferencedAssemblies System.Drawing}
  foreach($cell in $frames.Values){
   [ChainAlpha]::AirChain($g,($cell.x+$cell.offsetX),($cell.y+$cell.offsetY),$cell.sourceFrame)
  }
 }
 $g.Dispose();$src.Dispose()
 if($Character -eq 'Nazy' -and $name -in 'ToxicDominion','DominionCast','DominionBash','DominionShoulder'){
  if(-not ('DominionGloves' -as [type])){Add-Type -Path "$PSScriptRoot/dominion-gloves.cs" -ReferencedAssemblies System.Drawing}
  foreach($cell in $frames.Values){
   [DominionGloves]::Apply($img,$cell.x,$cell.y,$cell.sourceFrame,($name -eq 'ToxicDominion'))
  }
 }
 if($sel.id -eq 'cmxzy2k0f005a7uzxrqzs14bq'){
  # Round the chain links that meet the right edge at full extension.
  if(-not ('ChainAlpha' -as [type])){Add-Type -Path "$PSScriptRoot/chain-alpha.cs" -ReferencedAssemblies System.Drawing}
  foreach($cell in $frames.Values){
   if($cell.sourceFrame -ge 21 -and $cell.sourceFrame -le 32){
    [ChainAlpha]::FinishKick($img,($cell.x+$cell.offsetX),($cell.y+$cell.offsetY),$name,$cell.sourceFrame)
   }
  }
 }
 $chainSources=@{
  GroundBreaker='8F67CA042A8FF35587FC882BE7A6AD0FF71E50959F9AA22E691F786DC572E7E9'
  IronCyclone='655A7CA9CC85FAF6FAED797FCD5CF55E4F14130C6BC652D5E07B9012DE4B0476'
  ChainUppercut='B71354D4CCF275BA643388DC44DB4920C1941B98954E8ABA440E2E87838DF3F8'
  ChainHook='23C70C54ECD5992EB0D06754EA5ED115A646915CBC2AA30946A4445F3D5D6789'
  CrouchingLightKick='510ECCFEBC2ADC4303DE860E998A909DCF5E49FA30516F5C2FDAE2CF5F6DCFDD'
  CrouchingMediumKick='14563D245BE79509033AF58B3F1986A0E0EF33166A150821824E0A2979F0D066'
  CrouchingHeavyKick='3592075DB7CA84B338E120D1B570EC2DBEDA80EC446E4BFCAA8665AF067FFF5F'
  CrouchingLightPunch='7B2CB7019ACC6E95D17F5CB6BB7846F845C88B772480209E71C1636723BBBD88'
  CrouchingMediumPunch='09E9E83C1918C04CFBD10AD30384E3BE015B76ED75AF6AD93962D838B95D441C'
  CrouchingHeavyPunch='14E38D0F0F8A99AD38C5E0C7A237D62C9C70237333E25B1A624D9654FDAB8EC2'
  StandingLightKick='CA894B3153D3F59F23ABAA9A2385A43FFEDD2F87E9B199D49520017D3F65B956'
  StandingMediumKick='80CDF2E25BC330F6E4C7B75E1B4166C76E22A1EA52569B9EF4B2599BE7FF549D'
  StandingHeavyKick='6B464C2F4FBD57597DA85EB7B4FF229A9807037C167AEE298974B978D2A56FD4'
  StandingLightPunch='B2D02A5F2AF61F8DEEE29AF29A584DE21F1A0C1489BB1393138DD3897C4FE093'
  StandingMediumPunch='C6367C646642CFDE7BAA48F4181F4194CD46CF51535EF0704FFEA1E6EB48459E'
  StandingHeavyPunch='1C90533B0A6C3BCC2147DB72656D0A84E44BB4B71651AF130296A340C1A66226'
  Victory01='9AE4F558B3526D52BF52769C7C5C9F59FE9DFBE3327064DAEEC804770BEFB785'
  Victory02='C842EF2C98E7DB3DC0EF5150C9728EE207C99695A4E47FD3E702473D33D54E9B'
  Victory03='584E72AAD4FDC9F3BC6F14CB56D1E3EC1FE9EF578D248563C4264E55263B120B'
  Dizzy='6035570F92696D5AB75F129F398350230A996E4481147AF88ECF920B7D1BCDDB'
  Intro='2FB843AB876B5CB2EA4678FA60BC88FEA7BC8E24D9B193A38B43DF62C628B1BB'
  TimeOver='FA165405FE253BA12BEEE58A5AF659C50C77CADD5553E24253175B7A452373E7'
  DashForward='6DB2A61BB9ED32725549495EB467F31680F6CE9F69CE38F404292D10155EF155'
  DashBackward='FA5844366712649065E281B5DF4687B08639F105C6FFB9AD26B23395114D61AF'
  JumpForward='E146CB682DB9242D6092431BA431CF5313FBB4843900F42D3BEEBD2DFC4BDF09'
  JumpBackward='73C22F4FB8BFD3271D396BE3D2422564FDB3A85C8B91BD49B8BB314B687354C1'
  WakeUp='8729801B6E64801840E2B14D8A1012E6C3CA58586C9BD732610FF7DE30A01B29'
  SweepKnockdown='6BA02CD35B2BC2E383AF309EBB4119C97111E2AFFD58179F18BB2BD99083F697'
  HurtHigh='032676007CEE7751B3280F4FF7E8703593A7DD87047239CB5A527ECDDC03B4D6'
  HurtMedium='5A8BCCBBD3D34D05CDD9440A18703D6973B476606C739BBD71475422661BC976'
  HurtLow='622E7F5381DC28608CFF9042CB95A591A7D184890667FFD884B2F875197EDC43'
  HurtCrouched='D939E03F20DEAF4082272EBEDE34E0C3ACEAB9030E384BED8AFA0B64400F5643'
  Block='2B5238B70644AB38E7F045D71A3EBE4C2534485EA6249BFEA8F3D537A814F12B'
  CrouchBlock='16DC3EFE615F2402F607B09A191A01BAE94F197FB817EDB301A3B9109804910C'
  Crouch='29BE2A76F2ABCA337AF7C2925A3583A2F3C7E9D291780EA3DEBB1F4DECE6B1A6'
  Jump='57D9F7FE4C56553B1B6F356B1A13542F2BC9D6C94EDA9DAAD7009EE0BC352A61'
  Idle='54A7D0B75D4A850CF8D589A86E72D3B5BE1F1B6EEE0C830DDC29D12B25EB8B5D'
  WalkForward='DC0D549075D4C236AD2EA293E01D4F728EDF15B963AEF6726D51B9D1506B518B'
 }
 if($Character -eq 'Slave' -and $chainSources[$name] -and (Get-FileHash "$root/AutoSprite/$base.png").Hash -eq $chainSources[$name]){
  if(-not ('ChainAlpha' -as [type])){Add-Type -Path "$PSScriptRoot/chain-alpha.cs" -ReferencedAssemblies System.Drawing}
  $cleared=0
  foreach($cell in $frames.Values){
   if($sel.windup.trimmed -and $cell.source -ne $base){continue}
   $origin=if($whip){$cell.x+$cell.offsetX}else{$cell.x}
   $cleared+=[ChainAlpha]::Clean($img,$origin,$cell.y,$name)
   if($name -like 'Standing*Kick' -or $name -like 'Crouching*Kick'){
    [ChainAlpha]::FinishKick($img,($cell.x+$cell.offsetX),($cell.y+$cell.offsetY),$name,$cell.sourceFrame)
   }
  }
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
 if($name -eq 'Purification' -and $sel.id -eq 'cmxzyvpk500auiyso7c0q4dxo'){
  # Matching poses have a clean alpha channel in the hood opening.
  foreach($i in 7,12,13,18){
   $dst=$frames["$i"]
   $src=if($i -eq 7){$frames['6']}else{$frames['19']}
   for($y=208;$y -le 234;$y++){
    for($x=340;$x -le 393;$x++){
     $p=$img.GetPixel(($dst.x+$x),($dst.y+$y))
     $aRef=$img.GetPixel(($src.x+$x),($src.y+$y)).A
     if($aRef -lt $p.A){
      $img.SetPixel(($dst.x+$x),($dst.y+$y),$img.GetPixel(($src.x+$x),($src.y+$y)))
     }
    }
   }
  }
  # Last two wind-up cells have a wider opening with a dark outline.
  $opening=[Drawing.Drawing2D.GraphicsPath]::new()
  $opening.AddPolygon([Drawing.PointF[]]@('110,131 125,115 144,105 182,107 211,106 245,100 270,87 285,78 298,81 326,104 347,131 337,165 317,174 300,159 284,156 251,164 228,149 184,145 159,134 131,130'.Split(' ') | ForEach-Object {
   $u,$v=$_.Split(',')
   [Drawing.PointF]::new(320+$u/4,200+$v/4)
  }))
  $region=[Drawing.Region]::new($opening)
  foreach($i in 22,23){
   $dst=$frames["$i"]
   foreach($x in 347..407){
    foreach($y in 219..244){
     $p=$img.GetPixel(($dst.x+$x),($dst.y+$y))
     $edge=$p.B -gt 165 -and $p.R-$p.B -lt 30 -and $region.IsVisible([float]($x-1),[float]($y-1),[float]3,[float]3)
     if($edge -or ($opening.IsVisible([float]($x+.5),[float]($y+.5)) -and $p.G -gt 85)){
      $img.SetPixel(($dst.x+$x),($dst.y+$y),[Drawing.Color]::Transparent)
     }
    }
   }
  }
  $region.Dispose()
  $opening.Dispose()
 }
 if($name -eq 'PhantomKick' -and $sel.id -eq 'cmy00e9su000w9sgquxessnjf'){
  # AutoSprite baked white into the lace loops and the gap under the sleeve.
  foreach($cell in $frames.Values){
   if($cell.source -ne 'PhantomKick'){continue}
   $box=switch($cell.sourceFrame){
    16 {655,266,677,294}
    18 {669,263,685,294}
    {$_ -in 24,28,31} {666,281,684,295}
    38 {477,300,495,311}
   }
   if(!$box){continue}
   for($xx=$box[0];$xx -le $box[2];$xx++){
    for($yy=$box[1];$yy -le $box[3];$yy++){
     $p=$img.GetPixel(($cell.x+$xx),($cell.y+$yy))
     if($p.B -gt 136 -and $p.R-$p.B -lt 38){
      $img.SetPixel(($cell.x+$xx),($cell.y+$yy),[Drawing.Color]::Transparent)
     }
    }
   }
  }
 }
 if($name -eq 'ChainUppercut' -and $sel.id -eq 'cmy00xmgh000lcz7gec151ebd'){
  if(-not ('UppercutFace' -as [type])){Add-Type -Path "$PSScriptRoot/uppercut-face.cs" -ReferencedAssemblies System.Drawing}
  $face=[Drawing.Bitmap]::new((Resolve-Path "$root/AutoSprite/ChainUppercut-face.png").Path)
  try{
   foreach($cell in $frames.Values){
    if($cell.source -eq $base){[UppercutFace]::Apply($img,$face,$cell.x,$cell.y,$cell.sourceFrame)}
   }
  }finally{$face.Dispose()}
 }
 if($Character -eq 'Slave' -and $sel.id -in 'cmy00q0ls002r13jz70v3ka27','cmy01jzhx00465s2mjlb91wcs','cmy01s9760013oqxf2nemva94'){
  if(-not ('SpecialFace' -as [type])){Add-Type -Path "$PSScriptRoot/special-face.cs" -ReferencedAssemblies System.Drawing}
  $expression=if($name -eq 'GroundBreaker'){'Slam'}else{'Grit'}
  $face=[Drawing.Bitmap]::new((Resolve-Path "$root/AutoSprite/$expression-face.png").Path)
  try{
   foreach($cell in $frames.Values){
    [SpecialFace]::Apply($img,$face,$cell.x,$cell.y,$cell.sourceFrame,$name)
   }
  }finally{$face.Dispose()}
 }
 if($sel.id -eq 'cmy0327oy001n2gdd8kfy0ba9'){
  # Restore the cropped hand using the other palm from the same raised pose.
  $hand=$frames['34']
  $wrists=@(@(389,46),@(357,33),@(350,34),@(347,36),@(346,36),@(350,40),@(358,55))
  foreach($i in 28..41){
   $cell=$frames["$i"]
   $cx,$cy=$wrists[[math]::Floor(($i-28)/2)]
   for($v=-65;$v -le 0;$v++){
    for($u=-49;$u -le 53;$u++){
     $color=if($u -ge -39 -and $u -le 36){
      $img.GetPixel(($hand.x+478-$u),($hand.y+48+65+$v))
     }else{[Drawing.Color]::Transparent}
     $img.SetPixel(($cell.x+$cx+$u),($cell.y+48+$cy+$v),$color)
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
 if($whip){$meta.frame_size.w=$cellWidth;$meta.pivot.x=574/$cellWidth}
 $img.Dispose()
 [IO.File]::WriteAllText("$dest/$name.json",(@{frames=$frames;meta=$meta}|ConvertTo-Json -Depth 8))
}
& "$PSScriptRoot/previews.ps1" -Moves $Moves -Character $Character
node "$PSScriptRoot/build.cjs"
