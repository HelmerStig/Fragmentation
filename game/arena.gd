extends Node2D

const Fight = preload("res://fight.gd")
const ROOT = "res://generated/"
const FLOOR_Y = 610
const KEYS = [[KEY_A,KEY_D,KEY_W,KEY_F,KEY_G],[KEY_LEFT,KEY_RIGHT,KEY_UP,KEY_K,KEY_L]]
const PAD = [JOY_BUTTON_DPAD_LEFT,JOY_BUTTON_DPAD_RIGHT,JOY_BUTTON_A,JOY_BUTTON_B,JOY_BUTTON_X]
var fight = Fight.new()
var textures = {}
var sounds = {}
var players = []
var next_sound = 0
var reset_down = false

func _ready():
	for f in fight.fighters:
		for move in ["Idle","WalkForward","Jump","StandingLightPunch","HurtHigh","Block"]:
			var path = fight.clips[f.id+"/"+move].texture
			textures[path] = load(ROOT+path)
	for id in ["punch-light","block-high","whoosh-punch-light","jump-push","jump-land"]:
		sounds[id] = load(ROOT+id+".wav")
	for i in 6:
		var player = AudioStreamPlayer.new()
		player.volume_db = -6
		add_child(player)
		players.append(player)

func buttons(i, pad):
	var mask = 0
	for bit in 5:
		if Input.is_physical_key_pressed(KEYS[i][bit]) or (pad >= 0 and Input.is_joy_button_pressed(pad,PAD[bit])):
			mask |= 1 << bit
	if pad >= 0:
		var axis = Input.get_joy_axis(pad,JOY_AXIS_LEFT_X)
		if absf(axis) > 0.45:
			mask |= Fight.LEFT if axis < 0 else Fight.RIGHT
	return mask

func _physics_process(_delta):
	var pads = Input.get_connected_joypads()
	var restart = Input.is_physical_key_pressed(KEY_R)
	for pad in pads:
		restart = restart or Input.is_joy_button_pressed(pad,JOY_BUTTON_START)
	if restart and not reset_down:
		fight.reset()
	else:
		fight.step(buttons(0,pads[0] if pads.size()>0 else -1),buttons(1,pads[1] if pads.size()>1 else -1))
	reset_down = restart
	$CottonField.drift = (1280-fight.fighters[0].x-fight.fighters[1].x)*0.07
	for id in fight.events:
		var player = players[next_sound]
		player.stream = sounds[id]
		player.play()
		next_sound = (next_sound+1)%players.size()
	queue_redraw()

func label_at(message,x,y,width,size,alignment=HORIZONTAL_ALIGNMENT_CENTER):
	draw_string(ThemeDB.fallback_font,Vector2(x,y),message,alignment,width,size,Color("fff0d3"))

func _draw():
	for f in fight.fighters:
		draw_set_transform(Vector2(f.x,FLOOR_Y),0,Vector2(1,.13))
		draw_circle(Vector2.ZERO,111-f.y*.18,Color(0.15,.06,.02,.46))
	draw_set_transform(Vector2.ZERO)
	for f in fight.fighters:
		var clip = fight.clip(f)
		var frame = fight.boxes.pose(clip,f.age)
		var r = frame.region
		var rect = Rect2(r[0],r[1],r[2],r[3])
		var scale_px = 2.0/3.0
		draw_set_transform(Vector2(f.x,FLOOR_Y-f.y),0,Vector2(.74*f.face,.74))
		draw_texture_rect_region(textures[clip.texture],Rect2(-384,-618,768,768),Rect2(rect.position*scale_px,rect.size*scale_px))
		if f.flash>0:
			var color = Color.SKY_BLUE if f.action=="Block" else Color.GOLD
			for j in 11:
				var dir = Vector2.RIGHT.rotated(j*TAU/11)
				var center = Vector2(106,-376)
				draw_line(center+dir*15,center+dir*(95-f.flash*9),color,4,true)
		draw_set_transform(Vector2.ZERO)
	draw_rect(Rect2(0,0,1280,87),Color("211a19ed"))
	for i in 2:
		var f = fight.fighters[i]
		var x = 44+i*686
		label_at(f.id.to_upper(),x,37,506,23,HORIZONTAL_ALIGNMENT_LEFT if i==0 else HORIZONTAL_ALIGNMENT_RIGHT)
		draw_rect(Rect2(x,49,506,15),Color("503331"))
		var w = f.hp*5.06
		draw_rect(Rect2(x+(506-w)*i,49,w,15),Color("ffa54c") if i==0 else Color("7ddace"))
	label_at("VS",550,58,180,35)
	draw_rect(Rect2(0,664,1280,56),Color("211a19ed"))
	label_at("P1   A D   /   W salto   /   F parata   /   G pugno",0,699,550,17)
	label_at("R   RESET",550,699,180,17)
	label_at("P2   ← →   /   ↑ salto   /   K parata   /   L pugno",730,699,550,17)
	if fight.fighters[0].hp==0 or fight.fighters[1].hp==0:
		draw_rect(Rect2(0,285,1280,100),Color("211a19de"))
		label_at("K.O.    /    R   RIPROVA",0,350,1280,38)
