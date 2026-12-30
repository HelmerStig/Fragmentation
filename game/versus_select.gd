extends RefCounted

const IDS = ["KKK","Slave"]
const COLORS = [Color("41faff"),Color("ff497e")]
const GOLD = Color("ffce56")
const PORTRAITS = [preload("res://generated/portrait-kkk.png"),preload("res://generated/portrait-slave.png")]
const ARENAS = [preload("res://loader_mississippi.jpg"),preload("res://loader_cotton_field.jpg")]
const NAMES = ["MISSISSIPPI NIGHT","CAMPO DI COTONE"]
var picks = [0,1]
var locked = [false,false]
var since = [0.,0.]
var cpu = -1
var level = 3
var arena = 0
var stage
var step = "select":
	set(value):
		step=value
		if stage: sync_stage(true)

func sync_stage(active):
	stage.visible=active and step!="arena"
	var effects=canvas.get_parent()
	effects.arena_visible=stage.visible
	effects.backdrop.visible=not stage.visible
	if stage.visible: stage._process(0.)

var elapsed = 0.
var clips = {}
var mixer
var canvas
var font
const ResultTitle=preload("res://result_title.gd")
var neon_font=ResultTitle.make_font()
var sound = AudioStreamPlayer.new()
var sticks = {}

func setup(host):
	mixer=host.mixer
	canvas=host.effects.canvas
	font=host.font
	host.add_child(sound)
	sound.volume_db=-5
	for clip in JSON.parse_string(FileAccess.get_file_as_string("res://generated/moves.json")).moves:
		if clip.move in ["Idle","Victory01"]:
			clip.atlas=load("res://generated/"+clip.texture)
			clips[clip.character+clip.move]=clip

	stage=preload("res://last_arena/stage.gd").new()
	stage.selection=self
	host.add_child(stage)

func play(path):
	if canvas.get_window().get_meta("stage_muted",false): return
	sound.stream=load("res://generated/"+path+".wav")
	sound.play()

func advance(delta):
	elapsed+=delta
	if step=="locked" and elapsed>=1.15:
		step="arena"
		mixer.cue("arena")
		elapsed=0.
	return step=="vs" and elapsed>=2.2

func select_fighter(side,index):
	if locked[side]: return false
	var other=1-side
	if picks[other]==index:
		if locked[other]: return false
		picks[other]=picks[side]
	picks[side]=index
	return true

func confirm(side):
	if locked[side] or picks[0]==picks[1]: return
	mixer.cue("lock")
	locked[side]=true
	since[side]=elapsed
	play("voice-"+IDS[picks[side]].to_lower()+"-intro-1")
	if locked[0] and locked[1]:
		step="locked"
		elapsed=0.
		since=[0.,0.]

func navigate(e,key):
	var pads=canvas.get_node("/root/ToolsMenu").pads.devices
	var pad=e is InputEventJoypadButton or e is InputEventJoypadMotion
	var side=1 if key in [KEY_LEFT,KEY_RIGHT,KEY_U,KEY_KP_ENTER] else 0
	if pad:
		side=pads.find(e.device)
		if side<0: return
		if e is InputEventJoypadMotion:
			if e.axis!=JOY_AXIS_LEFT_X: return
			if absf(e.axis_value)<.35: sticks[e.device]=false
			if absf(e.axis_value)<.7 or sticks.get(e.device,false): return
			sticks[e.device]=true
			key=KEY_LEFT if e.axis_value<0 else KEY_RIGHT
		elif e.button_index==JOY_BUTTON_X: key=KEY_C
		elif e.button_index==JOY_BUTTON_Y: key=KEY_G
	if e is InputEventMouseButton and key==KEY_ENTER:
		var p=e.position
		if step=="select":
			if p.y>570:
				key=KEY_C if p.x<640 else KEY_G
			else:
				side=int(p.x>=640)
				if absf(p.x-640)<161:
					side=0 if not locked[0] else 1
					if not select_fighter(side,int(p.x>=640)): return
				confirm(side)
				return
		elif step=="arena":
			var index=int(p.x>=640)
			if not arena_rect(index).grow_individual(0,0,0,68).has_point(p): return
			arena=index
	var accept=key in [KEY_ENTER,KEY_KP_ENTER,KEY_SPACE,KEY_Z,KEY_U]
	if key in [KEY_ESCAPE,KEY_BACKSPACE]:
		mixer.cue("back")
		if step=="vs":
			step="arena"
		elif step!="select" or locked.has(true):
			step="select"
			locked=[false,false]
		else: return "back"
		elapsed=0.
		sound.stop()
		return
	if step=="arena":
		if key in [KEY_LEFT,KEY_RIGHT,KEY_A,KEY_D]:
			mixer.cue("arena")
			arena=1-arena
		if accept:
			mixer.cue("versus")
			step="vs"
			elapsed=0.
			play("announcer-fight")
		return
	if step=="vs":
		if accept and elapsed>.35: elapsed=3.
		return
	if step!="select": return
	if key in [KEY_C,KEY_G]: mixer.cue("cursor")
	if key==KEY_C:
		cpu={-1:1,1:0,0:-1}[cpu]
		locked=[false,false]
	elif key==KEY_G:
		if cpu>=0: level=level%5+1
	else:
		if pad and (cpu>=0 or pads.has(-1)) and locked[side]: side=1-side
		if not pad and key in [KEY_ENTER,KEY_SPACE]: side=int(locked[0])
		if key in [KEY_A,KEY_D,KEY_LEFT,KEY_RIGHT] and not locked[side]:
			if select_fighter(side,1-picks[side]): mixer.cue("cursor")
		if accept: confirm(side)

func text(x,y,value,size,color=Color.WHITE,width=400):
	var pos=Vector2(x-width*.5,y)
	if size>=29:
		for stroke in [22,12,6]:
			canvas.draw_string_outline(font,pos,value,1,width,size,stroke,Color(color,1.4/stroke))
	canvas.draw_string_outline(font,pos,value,1,width,size,6,Color("080619"))
	canvas.draw_string(font,pos,value,1,width,size,color)

func panel(rect,color):
	canvas.draw_rect(rect,Color("090822e8"))
	for n in [12,6,2]:
		canvas.draw_rect(rect,Color(color,2./n),false,n,true)

func current_pose(i):
	var id=IDS[picks[i]]
	var victory=locked[i] and step in ["select","locked"]
	var clip=clips[id+("Victory01" if victory else "Idle")]
	var tick=fposmod((elapsed-since[i] if victory else elapsed)*60.,clip.duration_ticks)
	var frame=clip.frames[0]
	for f in clip.frames:
		if f.at_tick>tick: break
		frame=f
	var r=frame.region
	var src=Rect2(r[0],r[1],r[2],r[3])
	var unit=2./3. # Atlas cells are 512 px, metadata uses 768 px.
	var tint=Color("78cfff") if i==1 and picks[0]==picks[1] else Color.WHITE
	return [clip.atlas,Rect2(src.position*unit,src.size*unit),tint]

func fighter_label(i):
	var id=IDS[picks[i]]
	var x=244+792*i
	var who="CPU" if cpu==i else "P"+str(i+1)
	var tint=COLORS[i]
	var tag=who+("   /   READY" if locked[i] and step!="vs" else "")
	var plate=PackedVector2Array([Vector2(x-60,580),Vector2(x+70,580),Vector2(x+60,623),Vector2(x-70,623)])
	canvas.draw_colored_polygon(plate,Color("080919ef"))
	canvas.draw_line(plate[2],plate[3],tint,3.)
	ResultTitle.fixed_title(canvas,neon_font,id.to_upper(),Vector2(x,601),24,tint,true)
	text(x,564,tag,22,Color.WHITE)

func draw_faceoff():
	var t=elapsed
	var open=smoothstep(0.,.42,t)
	var strike=smoothstep(.22,.52,t)
	var flare=exp(-6.*absf(t-.5))
	var bar=68.+292.*(1.-open)
	for i in 2:
		var side=2*i-1
		var tint=COLORS[i]
		var edge=Vector2(640+side*53,360-side*141)
		var tip=edge+Vector2(side*83,-side*218)*strike
		for w in [28,12,3]:
			canvas.draw_line(edge,tip,Color(tint,3./w),w,true)
		for j in 18:
			var p=fposmod((t-.42)*(1.1+.08*(j%5))+j*.618,1.)
			var pos=Vector2(640+side*(85+640*p),360+sin(j*27.)*(85+225*p))
			canvas.draw_line(pos,pos+Vector2(side*(15+75*flare),0),Color(tint,(1.-p)*strike*(.18+flare)),1.+j%3,true)
		var y=0 if i==0 else 720-bar
		canvas.draw_rect(Rect2(0,y,1280,bar),Color("050513"))
		var line_y=bar if i==0 else y
		canvas.draw_line(Vector2(0,line_y),Vector2(1280,line_y),tint,2.)
	if open>=1.:
		for i in 2: fighter_label(i)
		text(640,45,NAMES[arena],25,GOLD,850)
		text(640,694,"G E T   R E A D Y",18)
	if strike>0.:
		ResultTitle.fixed_title(canvas,neon_font,"VS",Vector2(640,360),maxi(1,roundi(124*strike+28*flare)),GOLD,true)
	canvas.draw_rect(Rect2(0,0,1280,720),Color(0,0,0,smoothstep(1.95,2.2,t)))

func arena_rect(index):
	return Rect2(54+index*602,188,570,320)

func draw():
	if step=="arena":
		canvas.draw_rect(Rect2(0,0,1280,720),Color("05051a88"))
		text(640,96,"STAGE SELECT",52,GOLD,920)
		for i in 2:
			var rect=arena_rect(i)
			var x=rect.position.x
			var color=GOLD if arena==i else Color("705c80")
			panel(rect,color)
			var tex=ARENAS[i]
			var size=tex.get_size()
			var crop=rect.size*minf(size.x/570.,size.y/320.)*(.92+.04*sin(elapsed*.9))
			canvas.draw_texture_rect_region(tex,rect,Rect2((size-crop)*.5,crop),Color.WHITE if arena==i else Color("777787"))
			text(x+285,562,NAMES[i],29,color,570)
		text(640,666,"CLIC PER INIZIARE      ←  →    ARENA      INVIO / A    INIZIA      ESC / B    INDIETRO",19,Color.WHITE,1120)
		return
	if step=="vs":
		draw_faceoff()
		return
	for i in 2: fighter_label(i)
	ResultTitle.fixed_title(canvas,neon_font,"CHARACTER SELECT",Vector2(640,67),28,Color("ff158e"))
	for i in 2:
		var x=489+158*i
		var rect=Rect2(x,255,144,156)
		var tint=COLORS[picks.find(i)] if picks.has(i) else Color("665580")
		panel(rect,tint)
		canvas.draw_texture_rect(PORTRAITS[i],rect.grow(-5),false)
		ResultTitle.fixed_title(canvas,neon_font,IDS[i].to_upper(),Vector2(x+72,390),19,tint,true)
	for side in 2:
		var x=561+158*picks[side]
		var y=240+202*side
		canvas.draw_line(Vector2(x-68,252+162*side),Vector2(x+68,252+162*side),COLORS[side],5)
		text(x,y,("CPU" if cpu==side else "P"+str(side+1))+("  ✓" if locked[side] else ""),20,COLORS[side])
	panel(Rect2(350,593,580,46),Color("8051cc"))
	text(494,623,"C / X    CPU   "+["OFF","P1","P2"][cpu+1],18,GOLD)
	text(784,623,"G / Y    LIVELLO   "+str(level) if cpu>=0 else "DUE GIOCATORI",18)
	text(640,684,"P1   A D + Z      •      P2   ← → + U      •      PAD   ◀ ▶ + A      •      ESC / B   INDIETRO",17,Color.WHITE,1200)
