extends SceneTree

const F=preload("res://fight.gd")
const Pads=preload("res://local_pads.gd")

func _init():
	run.call_deferred()

func key(code,down):
	var e=InputEventKey.new()
	e.physical_keycode=code
	e.keycode=code
	e.pressed=down
	Input.parse_input_event(e)
	Input.flush_buffered_events()

func button(id,code,down):
	var e=InputEventJoypadButton.new()
	e.device=id
	e.button_index=code
	e.pressed=down
	Input.parse_input_event(e)
	Input.flush_buffered_events()

func axis(id,code,value):
	var e=InputEventJoypadMotion.new()
	e.device=id
	e.axis=code
	e.axis_value=value
	Input.parse_input_event(e)
	Input.flush_buffered_events()

func confirm(boot,id):
	var e=InputEventJoypadButton.new()
	e.device=id
	e.button_index=JOY_BUTTON_A
	e.pressed=true
	boot._input(e)

func run():
	var menu=root.get_node("ToolsMenu")
	print("Detected pads ",Input.get_connected_joypads()," slots ",menu.pads.devices)
	assert(menu.pads.devices.count(-1)==2-mini(2,Input.get_connected_joypads().size()))
	for device in Input.get_connected_joypads(): print("Godot pad ",device," ",Input.get_joy_name(device))
	var pads=Pads.new()
	menu.pads=pads
	root.set_meta("stage_muted",true)
	var boot=load("res://boot.tscn").instantiate()
	root.add_child(boot)
	boot.page="main"
	boot.row=1
	boot.choose()
	boot.versus.cpu=-1
	pads.connection(4,true,"alpha")
	pads.connection(7,true,"beta")
	confirm(boot,7)
	assert(boot.versus.locked==[false,true])
	pads.connection(4,false)
	pads.connection(9,true,"alpha")
	confirm(boot,4)
	assert(boot.versus.locked==[false,true])
	confirm(boot,9)
	assert(boot.versus.step=="locked")
	boot.free()
	pads.connection(7,false)
	pads.connection(9,false)
	menu.mode="versus"
	menu.lineup=["Slave","KKK"]
	root.set_meta("swap_controls",false)
	var stage=load("res://cotton_field.tscn").instantiate()
	root.add_child(stage)
	var view=stage.fighters
	view.set_physics_process(false)
	view.intro.stop()
	var sim=view.sim
	key(KEY_D,true)
	key(KEY_U,true)
	assert(view.player_buttons(0)==F.RIGHT and view.player_buttons(1)==F.PUNCH)
	key(KEY_D,false)
	key(KEY_U,false)
	pads.connection(4,true,"alpha")
	axis(4,JOY_AXIS_LEFT_X,-.8)
	axis(4,JOY_AXIS_TRIGGER_LEFT,.9)
	assert(view.player_buttons(0)==(F.LEFT|F.DEFLECT))
	axis(4,JOY_AXIS_LEFT_X,0.)
	axis(4,JOY_AXIS_TRIGGER_LEFT,0.)
	button(4,JOY_BUTTON_X,true)
	key(KEY_LEFT,true)
	assert(view.player_buttons(0)==F.PUNCH and view.player_buttons(1)==F.LEFT)
	key(KEY_LEFT,false)
	for cpu in [0,1]:
		menu.cpu_slot=cpu
		assert(view.player_buttons(1-cpu)==F.PUNCH and view.player_buttons(cpu)==0)
	menu.cpu_slot=-1
	pads.connection(7,true,"beta")
	button(7,JOY_BUTTON_A,true)
	assert(view.player_buttons(0)==F.PUNCH and view.player_buttons(1)==F.LIGHT_KICK)
	pads.connection(4,false)
	assert(view.player_buttons(0)==0 and view.player_buttons(1)==F.LIGHT_KICK)
	button(4,JOY_BUTTON_X,false)
	pads.connection(9,true,"alpha")
	assert(pads.devices==[9,7])
	pads.connection(10,true,"third")
	assert(pads.devices==[9,7])
	pads.connection(9,false)
	pads.connection(7,false)
	pads.connection(7,true,"beta")
	pads.connection(9,true,"alpha")
	assert(pads.devices==[9,7])
	button(9,JOY_BUTTON_X,true)
	for swapped in [false,true]:
		if swapped: view.swap_controls()
		assert(view.swapped==swapped)
		sim.reset_match()
		view.apply_controls(view.player_buttons(0),view.player_buttons(1))
		assert(sim.fighters[int(swapped)].action=="StandingLightPunch")
		assert(sim.fighters[1-int(swapped)].action=="StandingLightKick")
		view.hud.update_hud(0.,Vector2(1280,720),1.)
		var pause=stage.pause_menu
		pause.open_menu()
		assert(pause.preview_side==int(swapped))
		for i in 2:
			var id=sim.lineup[i]
			var tag="P"+str((1-i if swapped else i)+1)
			assert(view.hud.name_labels[i].text==id.to_upper()+"  "+tag)
			assert(view.hud.portrait_rects[i].texture==view.hud.PORTRAITS[id])
			assert(pause.guides[i].id==id and pause.guides[i].portrait==pause.PORTRAITS[id])
		pause.close_menu()
		view.set_physics_process(false)
	button(9,JOY_BUTTON_X,false)
	button(7,JOY_BUTTON_A,false)
	menu.cpu_slot=0
	assert(view.hud.player_tag(1)=="CPU")
	stage.pause_menu.open_menu()
	assert(stage.pause_menu.preview_side==0)
	stage.pause_menu.close_menu()
	sim.match_winner=0
	sim.round_over_ticks=stage.victory.DELAY
	stage.victory._process(1.)
	assert(stage.victory.visible and stage.victory.slot==1 and stage.victory.winner==0)
	stage.victory.rematch()
	assert(view.swapped and sim.match_winner==-1)
	stage.free()
	print("OK local controls, reconnect, CPU, swap, HUD, guide and results")
	quit()
