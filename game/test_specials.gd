extends SceneTree
const Fight = preload("res://fight.gd")

func _init():
	run.call_deferred()

func run():
	var night = "--night" in OS.get_cmdline_user_args()
	var stage = load("res://mississippi.tscn" if night else "res://cotton_field.tscn").instantiate()
	root.add_child(stage)
	var view = stage.fighters
	view.set_physics_process(false)
	view.intro.stop()
	var toggle = InputEventKey.new()
	toggle.keycode = KEY_F6
	toggle.pressed = true
	var initial = view.motion_audio.enhanced
	stage._unhandled_input(toggle)
	assert(view.motion_audio.enhanced!=initial)
	stage._unhandled_input(toggle)
	assert(view.motion_audio.enhanced==initial)
	var sim = view.sim
	var capture = "--capture" in OS.get_cmdline_user_args()
	var sheet = Image.create(960,1080,false,Image.FORMAT_RGBA8)
	for i in 2:
		for j in 4:
			sim.reset()
			view.effects.update_fire()
			view.sparks.clear()
			var f = sim.fighters[i]
			var v = sim.fighters[1-i]
			var move = Fight.SPECIALS[f.id][j]
			var gap = [[620,260,395,620],[600,600,250,450]][i][j]
			f.x = 640-f.face*gap/2
			v.x = 640+f.face*gap/2
			var forward = Fight.RIGHT if i==0 else Fight.LEFT
			var back = Fight.LEFT if i==0 else Fight.RIGHT
			var dir = forward if j in ([0,2,3] if i==0 else [0,1]) else back
			var attack = [[Fight.MEDIUM,Fight.MEDIUM,Fight.MEDIUM_KICK,Fight.MEDIUM_KICK],[Fight.PUNCH,Fight.HEAVY,Fight.PUNCH,Fight.LIGHT_KICK]][i][j]
			for input in [Fight.DOWN,Fight.DOWN|dir,dir|attack]:
				sim.step(input if i==0 else 0,input if i==1 else 0)
			while f.first_key: sim.step(0,0)
			assert(f.action=={"PhantomKick":"SpectralMarch","ChainUppercut":"ChainHook"}.get(move,move),str(move))
			var hits = 0
			var snap = [[72,55,26,38],[21,63,26,32]][i][j]
			for t in 220:
				sim.step(Fight.MEDIUM_KICK if move=="PhantomKick" and t==24 else 0,Fight.PUNCH if move=="ChainUppercut" and t==30 else 0)
				var light = view.effects.update_fire()
				if f.action==move and f.age==snap and move in ["Hellfire","Purification"]:
					assert(light.z>0. and not view.effects.embers.is_empty())
				view.motion_audio.update(sim)
				view.sparks.advance(sim.impacts,sim.dust_events)
				for h in sim.impacts:
					assert(h.target==1-i and not h.blocked)
					if move=="Purification": assert(f.clock==34,str(f.clock))
					if move=="ChainUppercut" and hits==1: assert(f.age==63)
					hits+=1
				if capture and snap>=0 and f.action==move and f.age>=snap:
					snap=-1
					await process_frame
					await RenderingServer.frame_post_draw
					if move=="ChainHook":
						assert(view.effects.chain.visible)
						assert(view.effects.chain.material.get_shader_parameter("night")==night)
					var img = root.get_texture().get_image()
					img.resize(480,270)
					sheet.blit_rect(img,Rect2i(0,0,480,270),Vector2i(i*480,j*270))
			assert(hits==(0 if move=="SpectralMarch" else 2 if move=="ChainUppercut" else 1),move+str(hits))
			assert(f.action=="Idle" and v.action=="Idle" and sim.shots.is_empty(),str(move))
			assert(view.effects.embers.is_empty() and view.effects.fire_source()==Vector4.ZERO)
	sim.reset()
	for input in [Fight.LEFT,Fight.DOWN,Fight.DOWN|Fight.LEFT|Fight.PUNCH]: sim.step(0,input)
	assert(sim.fighters[1].action=="IronCyclone")
	for guard in [false,true]:
		sim.reset()
		for input in [Fight.DOWN,Fight.RIGHT|Fight.PUNCH]: sim.step(input,0)
		assert(sim.fighters[0].action=="Purification",str(sim.fighters[0]))
		var hits = 0
		for t in 150:
			sim.step(0,Fight.RIGHT if guard and t>=12 else 0)
			for h in sim.impacts:
				assert(h.blocked==guard)
				hits+=1
		assert(hits==1,str([guard,hits,sim.fighters]))
	if capture: sheet.save_png("res://.godot/specials-night.png" if night else "res://.godot/specials-review.png")
	stage.free()
	print("OK 8 specials")
	quit()
