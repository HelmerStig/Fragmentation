extends Node2D

@onready var mixer=get_node("/root/AudioDirector")
var effects = preload("res://loading_screen.gd").new()
const MAIN = ["STORY MODE", "1P VS 2P", "GUIDE", "ALLENAMENTO", "OPZIONI", "DEBUG", "ESCI"]
const HINTS = ["Prologo  /  Mississippi Night", "Due giocatori o sfida contro la CPU", "Mosse, combo e anteprime animate", "Energia libera e recupero vita", "Audio e filtro CRT", "Prototipo originale con scorciatoie", "Chiudi il gioco"]
const GOLD = Color("ffbc57")
var page = "title":
	set(value):
		page = value
		effects.show_logo = page=="title"
		if versus: versus.sync_stage(page=="versus")
var row = 0
var home_row = 0
var versus
var font = SystemFont.new()
var clock = 0.0
var stick = Vector2.ZERO

func _ready():
	font.font_names = PackedStringArray(["Arial Black","Bahnschrift","Arial"])
	font.font_weight = 900
	if ToolsMenu.return_row >= 0:
		page = "main"
		row = ToolsMenu.return_row
		ToolsMenu.return_row = -1

	add_child(effects)
	effects.layer = 1
	effects.show_progress = false
	effects.canvas.draw.connect(draw_menu)
	effects.begin("",true,true)
	if not ToolsMenu.return_select.is_empty():
		var saved=ToolsMenu.return_select
		ToolsMenu.return_select={}
		choose()
		for i in 2: versus.picks[i]=versus.IDS.find(saved.ids[i])
		versus.cpu=saved.cpu
		versus.level=saved.level
		versus.arena=saved.arena
		if saved.arena_only:
			versus.locked=[true,true]
			versus.step="arena"

func _process(delta):
	clock += delta
	if page=="versus" and not ToolsMenu.loading and versus.advance(delta):
		launch("versus")
	effects.crt.visible = get_window().get_meta("stage_crt",true)
	effects.buffer.visible = effects.crt.visible

func rows():
	match page:
		"main": return MAIN
		"options": return ["AUDIO     /     " + ("OFF" if get_window().get_meta("stage_muted",false) else "ON"), "MUSICA     /     < %d%% >" % mixer.music_volume, "SUONI MENU     /     < %d%% >" % mixer.menu_volume, "CRT     /     " + ("ON" if get_window().get_meta("stage_crt",true) else "OFF"), "INDIETRO"]
		"story": return ["COMBATTI", "INDIETRO"]
		"exit": return ["ANNULLA", "ESCI"]
	return []

func launch(mode):
	ToolsMenu.mode = mode
	ToolsMenu.cpu_slot = versus.cpu if mode=="versus" else (1 if mode=="story" else -1)
	ToolsMenu.lineup = ["KKK","Slave"]
	ToolsMenu.difficulty = 3
	if mode=="versus":
		ToolsMenu.difficulty = versus.level
		for i in 2: ToolsMenu.lineup[i]=versus.IDS[versus.picks[i]]
	var window = get_window()
	window.set_meta("swap_controls", mode=="story")
	window.set_meta("stage_help",mode=="debug")
	window.set_meta("stage_hud",true)
	if window.has_meta("intro_played"): window.remove_meta("intro_played")
	ToolsMenu.open_scene(ToolsMenu.DAY if mode=="versus" and versus.arena==1 else ToolsMenu.NIGHT)

func back():
	if page=="main":
		page="title"
		row=0
	else:
		page="main"
		row=home_row

func choose(direction=0):
	if page=="main":
		if direction: return
		home_row=row
		var mode = ["story","versus","guide","training","options","debug","exit"][row]
		if mode in ["guide","training","debug"]:
			launch(mode)
			return
		page=mode
		row=0
		if mode=="versus":
			if not versus:
				versus=preload("res://versus_select.gd").new()
				versus.setup(self)
			versus.step="select"
			versus.locked=[false,false]
			versus.elapsed=0.
			versus.sync_stage(true)
	elif page=="options":
		if row==4:
			if not direction: back()
		elif row in [1,2]:
			mixer.adjust(row==1,direction if direction else 1)
		else:
			var key = "stage_muted" if row==0 else "stage_crt"
			get_window().set_meta(key,not get_window().get_meta(key,row==3))
	elif not direction:
		if page=="story" and row==0: launch("story")
		elif page=="exit" and row==1: get_tree().quit()
		else: back()

func _input(e):
	if ToolsMenu.loading or ToolsMenu.overlay.error_file!="": return
	var key = KEY_NONE
	if e is InputEventJoypadMotion:
		if page=="versus":
			versus.navigate(e,key)
			return
		if page=="title" or not e.axis in [JOY_AXIS_LEFT_X,JOY_AXIS_LEFT_Y]: return
		var axis = e.axis
		if absf(e.axis_value)<0.35: stick[axis]=0
		if absf(e.axis_value)<0.7 or stick[axis]!=0: return
		stick[axis]=signf(e.axis_value)
		key = (KEY_LEFT if e.axis_value<0 else KEY_RIGHT) if axis==0 else (KEY_UP if e.axis_value<0 else KEY_DOWN)
	elif e is InputEventKey or e is InputEventJoypadButton or e is InputEventMouseButton:
		if not e.pressed or e.is_echo(): return
		if page=="title":
			mixer.cue("start")
			page="main"
			get_viewport().set_input_as_handled()
			return
		if e is InputEventKey: key=e.keycode
		elif e is InputEventJoypadButton:
			key={JOY_BUTTON_A:KEY_ENTER,JOY_BUTTON_START:KEY_ENTER,JOY_BUTTON_B:KEY_ESCAPE,JOY_BUTTON_DPAD_UP:KEY_UP,JOY_BUTTON_DPAD_DOWN:KEY_DOWN,JOY_BUTTON_DPAD_LEFT:KEY_LEFT,JOY_BUTTON_DPAD_RIGHT:KEY_RIGHT}.get(e.button_index,KEY_NONE)
		elif e.button_index==MOUSE_BUTTON_RIGHT: key=KEY_ESCAPE
		elif e.button_index==MOUSE_BUTTON_LEFT: key=KEY_ENTER
	if page=="versus":
		if e is InputEventKey or e is InputEventJoypadButton or e is InputEventMouseButton:
			get_viewport().set_input_as_handled()
			if versus.navigate(e,key)=="back": back()
		return
	if e is InputEventMouseMotion or (e is InputEventMouseButton and key==KEY_ENTER):
		var idx=floori((e.position.y-list_top())/54.0)
		if e.position.x<72 or e.position.x>606 or idx<0 or idx>=rows().size(): return
		if row!=idx and e is InputEventMouseMotion: mixer.cue("cursor")
		row=idx
	if key==KEY_NONE: return
	get_viewport().set_input_as_handled()
	if key in [KEY_ESCAPE,KEY_BACKSPACE]: mixer.cue("back")
	elif key in [KEY_UP,KEY_W,KEY_DOWN,KEY_S]: mixer.cue("cursor")
	elif key in [KEY_LEFT,KEY_A,KEY_RIGHT,KEY_D] and page=="options": mixer.cue("cursor")
	elif key in [KEY_ENTER,KEY_KP_ENTER,KEY_SPACE]: mixer.cue("confirm")
	match key:
		KEY_ESCAPE,KEY_BACKSPACE: back()
		KEY_UP,KEY_W: row=posmod(row-1,rows().size())
		KEY_DOWN,KEY_S: row=posmod(row+1,rows().size())
		KEY_LEFT,KEY_A: choose(-1)
		KEY_RIGHT,KEY_D: choose(1)
		KEY_ENTER,KEY_KP_ENTER,KEY_SPACE: choose()

func list_top():
	return 390 if page=="story" else 202

func label(x,y,s,size,color=Color.WHITE,width=-1):
	effects.canvas.draw_string(font,Vector2(x,y),s,HORIZONTAL_ALIGNMENT_CENTER if width>0 else HORIZONTAL_ALIGNMENT_LEFT,width,size,color)

func draw_menu():
	if page=="versus":
		versus.draw()
		return
	if page=="title":
		effects.canvas.draw_rect(Rect2(382,559,516,60),Color("100912df"))
		label(0,598,"PRESS ANY BUTTON TO START",25,Color(GOLD,0.78+0.22*sin(clock*4)),1280)
		return
	effects.canvas.draw_colored_polygon(PackedVector2Array([Vector2.ZERO,Vector2(776,0),Vector2(636,720),Vector2(0,720)]),Color("100c15ef"))
	effects.canvas.draw_line(Vector2(776,0),Vector2(636,720),Color("f25036"),3)
	label(80,98,"VICEBOUND",62)
	var title={"main":"MENU PRINCIPALE","versus":"1P VS 2P     /     CONFIGURAZIONE","story":"PROLOGO     /     MISSISSIPPI NIGHT","options":"OPZIONI","exit":"USCIRE DAL GIOCO?"}
	label(84,150,title[page],19,GOLD)
	if page=="story":
		for i in 4:
			label(84,224+i*33,["Il fuoco ha già raggiunto il campo.","Tra Slave e il fiume resta un uomo","avvolto nel fumo. Spezza le catene","e apriti un varco prima dell’alba."][i],21)
	var choices=rows()
	for i in choices.size():
		var y=list_top()+54*i
		if i==row:
			effects.canvas.draw_rect(Rect2(72,y,534,50),GOLD)
			effects.canvas.draw_rect(Rect2(62,y,5,50),Color("ff513a"))
		var ink=Color("190f16") if i==row else Color.WHITE
		label(91,y+32,"%02d" % (i+1),15,ink if i==row else GOLD)
		label(144,y+35,choices[i],26,ink)
	if page=="options": label(84,621,"←  →    Regola il volume",18,GOLD)
	if page=="main": label(84,621,HINTS[row],18,GOLD)
	effects.canvas.draw_line(Vector2(84,650),Vector2(601,650),Color("814531"))
	label(84,688,"INVIO / A    CONFERMA           ESC / B    INDIETRO",15)
