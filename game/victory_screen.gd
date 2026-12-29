extends Node2D

const OPTIONS=["REMATCH","CHARACTER SELECT","STAGE SELECT","MAIN MENU"]
const QUOTES={"KKK":"Anche la cenere ricorda il fuoco.","Slave":"Ogni catena ha un punto debole."}
const GOLD=Color("ffcc50")
const BLUE=Color("45edff")
const PINK=Color("ff367a")
const INK=Color("090819")
const DELAY=158
var stage
var sim
var winner=-1
var row=0
var age=0.
var held=false
var leaving=false
var font=SystemFont.new()
var shortcuts_were_visible=false
var accent=BLUE
var grade=""
var slot=0

func _ready():
	z_index=12
	hide()
	sim=stage.fighters.sim
	font.font_names=PackedStringArray(["Arial Black","Bahnschrift","Arial"])
	font.font_weight=900

func rank_for(side):
	# A clean sweep and little damage taken reward defense. Combos add up to 20.
	var score=clampi(80-10*sim.wins[1-side]-roundi(sim.match_damage[1-side]*.25)+mini(20,sim.match_best[side]*4),0,100)
	if score>=90: return "S"
	if score>=75: return "A"
	if score>=60: return "B"
	if score>=45: return "C"
	return "D"

func _process(delta):
	if not visible:
		if not sim.match_rules or sim.match_winner<0 or sim.round_over_ticks<DELAY or stage.pause_menu.open: return
		winner=sim.match_winner
		slot=1-winner if stage.fighters.swapped else winner
		accent=BLUE if slot==0 else PINK
		grade=rank_for(winner)
		shortcuts_were_visible=stage.shortcuts.visible
		stage.shortcuts.hide()
		stage.air.material.set_shader_parameter("results",true)
		stage.fighters.set_physics_process(false)
		row=0
		age=0.
		held=false
		show()
	age+=delta
	queue_redraw()

func select(index):
	if row==index: return
	row=index
	get_node("/root/AudioDirector").cue("cursor")

func rematch(swap=false):
	hide()
	stage.air.material.set_shader_parameter("results",false)
	stage.shortcuts.visible=shortcuts_were_visible
	var view=stage.fighters
	view.intro.stop()
	view.demo_mode=""
	view.cpu_jump=false
	view.motion_audio.reset()
	view.sparks.clear()
	sim.reset_match()
	if swap: view.swap_controls()
	view.hud.reset_visuals()
	view.set_physics_process(true)
	stage.drift=0.
	stage.follow_x=0.
	stage.zoom_target=8.6
	stage.update_shortcuts()

func choose():
	get_node("/root/AudioDirector").cue("confirm")
	if row==0:
		rematch()
		return
	leaving=true
	var menu=get_node("/root/ToolsMenu")
	if row==3: menu.go_home.call_deferred()
	else: menu.reopen_versus.call_deferred(stage,row==2)

func layout():
	var size=get_viewport_rect().size
	var scale_factor=minf(size.x/1280.,size.y/720.)
	return Transform2D(0.,Vector2.ONE*scale_factor,0.,(size-Vector2(1280,720)*scale_factor)*.5)

func item_rect(i):
	return Rect2(752,389+57*i,435,48)

func handle_input(e):
	if leaving or age<.35: return
	if e is InputEventMouseButton and e.pressed and e.button_index==MOUSE_BUTTON_LEFT:
		var pos=layout().affine_inverse()*(Vector2(stage.prepared.size)*e.position/stage.get_viewport_rect().size)
		for i in OPTIONS.size():
			if item_rect(i).has_point(pos):
				select(i)
				choose()
		return
	if e is InputEventJoypadMotion:
		if e.axis!=JOY_AXIS_LEFT_Y: return
		if absf(e.axis_value)<.35: held=false
		if not held and absf(e.axis_value)>.7:
			held=true
			select(posmod(row+int(signf(e.axis_value)),OPTIONS.size()))
		return
	if not e.is_pressed() or e.is_echo(): return
	var key=KEY_NONE
	if e is InputEventKey: key=e.keycode
	if e is InputEventJoypadButton:
		key={JOY_BUTTON_DPAD_UP:KEY_UP,JOY_BUTTON_DPAD_DOWN:KEY_DOWN,JOY_BUTTON_A:KEY_ENTER,JOY_BUTTON_START:KEY_R,JOY_BUTTON_Y:KEY_F4,JOY_BUTTON_B:KEY_ESCAPE}.get(e.button_index,KEY_NONE)
	match key:
		KEY_UP,KEY_W: select(posmod(row-1,OPTIONS.size()))
		KEY_DOWN,KEY_S: select(posmod(row+1,OPTIONS.size()))
		KEY_ENTER,KEY_KP_ENTER,KEY_SPACE: choose()
		KEY_R,KEY_F4: rematch(key==KEY_F4)
		KEY_ESCAPE: select(3)
		KEY_M: stage.set_mute(not stage.muted)
		KEY_C: stage.set_crt(not stage.crt)

func label(x,y,value,size,color=Color.WHITE,width=-1,align=HORIZONTAL_ALIGNMENT_LEFT):
	draw_string(font,Vector2(x,y),value,align,width,size,color)

func actor(index,move,foot,scale_factor,tint):
	var clip=sim.clips[sim.fighters[index].id+"/"+move]
	var t=minf(age*60.,clip.duration_ticks-1.) if index==winner else fposmod(age*60.,clip.duration_ticks)
	var frame=sim.boxes.pose(clip,t)
	var r=frame.region
	var src=Rect2(r[0],r[1],r[2],r[3])
	draw_set_transform_matrix(layout()*Transform2D(0.,Vector2(scale_factor if index==winner else -scale_factor,scale_factor),0.,foot))
	draw_texture_rect_region(stage.fighters.sheets[clip.texture],Rect2(-256,-411,512,512),Rect2(src.position*2./3.,src.size*2./3.),tint)
	draw_set_transform_matrix(layout())

func _draw():
	if winner<0: return
	var fighter=sim.fighters[winner].id
	var slide=1.-smoothstep(0.,.42,age)
	draw_rect(get_viewport_rect(),INK)
	draw_set_transform_matrix(layout())
	draw_texture_rect(preload("res://world_fire.png"),Rect2(0,0,1180,720),false,Color("946c81"))
	draw_rect(Rect2(0,0,1280,720),Color("0c071b64"))
	draw_circle(Vector2(312,294),230,Color(accent,.11))
	for radius in [233,242,260]:
		draw_arc(Vector2(312,294),radius,age*.1,age*.1+5.4,128,Color(accent,.47),2.,true)
	for i in 58:
		var p=Vector2(fmod(i*129.3,720.),585.-fposmod(i*63.+age*(20+i%56),590.))
		draw_line(p,p+Vector2(-2,4),Color(GOLD,.65),1.5)
	draw_rect(Rect2(0,513,738,207),Color("100818de"))
	for i in 10:
		var y=514.+i*i*2.7
		draw_line(Vector2(0,y),Vector2(745,y),Color(accent,.24))
	actor(1-winner,"Grounded",Vector2(493,555),.87,Color("b8a2bd"))
	draw_set_transform_matrix(layout()*Transform2D(0.,Vector2(1.,.11),0.,Vector2(248,594)))
	draw_circle(Vector2.ZERO,188,Color("050212df"))
	draw_set_transform_matrix(layout())
	var motion=sim.fighters[winner].action
	if motion not in ["Victory01","Victory02","Victory03"]: motion="Victory01"
	actor(winner,motion,Vector2(246.-slide*235,596),1.39,Color.WHITE)
	draw_colored_polygon(PackedVector2Array([Vector2(735,0),Vector2(1280,0),Vector2(1280,720),Vector2(610,720)]),INK)
	draw_line(Vector2(735,0),Vector2(610,720),accent,4.,true)
	draw_rect(Rect2(0,609,629,111),Color("080619ed"))
	label(45,650,fighter.to_upper(),32,accent)
	label(45,687,"«"+QUOTES[fighter]+"»",21)
	var player="CPU" if get_node("/root/ToolsMenu").cpu_slot==slot else "P"+str(slot+1)
	label(762,67,"%s   /   %s       %d  –  %d" % [player,sim.round_over,sim.wins[winner],sim.wins[1-winner]],19,accent)
	var pos=Vector2(750+slide*480,162)
	for stroke in [20,10,5]:
		draw_string_outline(font,pos,"VICTORY",0,-1,88,stroke,Color(accent,1.3/stroke))
	draw_string(font,pos,"VICTORY",0,-1,88,GOLD)
	draw_line(Vector2(752,190),Vector2(1187,190),accent,2.)
	var stats=[["COLPI",sim.match_hits[winner]],["DANNI",sim.match_damage[winner]],["COMBO MAX",sim.match_best[winner]],["VITA FINALE",str(sim.fighters[winner].hp)+"%"]]
	for i in stats.size():
		var y=230+i*34
		label(756,y,stats[i][0],17,Color("c4c1dc"))
		label(932,y,str(stats[i][1]),20,Color.WHITE,80,HORIZONTAL_ALIGNMENT_RIGHT)
	label(1045,232,"RANK",16,accent,145,HORIZONTAL_ALIGNMENT_CENTER)
	label(1045,336,grade,100,GOLD,145,HORIZONTAL_ALIGNMENT_CENTER)
	for i in OPTIONS.size():
		var r=item_rect(i)
		var selected=row==i
		draw_rect(r,accent if selected else Color("211e36"))
		label(774,r.position.y+32,OPTIONS[i],21,INK if selected else Color.WHITE)
		if selected: label(1143,r.position.y+32,">",20,INK)
	label(753,653,"INVIO / A   CONFERMA     •     F4 / Y   SCAMBIA",15,Color("ccc4dd"))
	draw_set_transform(Vector2.ZERO)
