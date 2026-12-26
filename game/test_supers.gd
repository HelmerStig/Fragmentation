extends SceneTree
const Fight = preload("res://fight.gd")

func _init():
	run.call_deferred()

func run():
	var stage = load("res://mississippi.tscn" if "--night" in OS.get_cmdline_user_args() else "res://cotton_field.tscn").instantiate()
	root.add_child(stage)
	var view = stage.fighters
	view.set_physics_process(false)
	view.intro.stop()
	var sim = view.sim
	var capture = "--capture" in OS.get_cmdline_user_args()
	var sheet = Image.create(960,810,false,Image.FORMAT_RGBA8)
	for i in 2:
		for mode in ["hit","guard","cancel","corner"]:
			sim.reset()
			view.motion_audio.reset()
			var f = sim.fighters[i]
			var v = sim.fighters[1-i]
			if mode=="corner":
				v.x = 640+f.face*(512+sim.stage_extension)
				f.x = v.x-185*f.face
			if mode=="cancel":
				f.x = v.x-150*f.face
				for n in 25:
					var input = Fight.PUNCH if n==0 else 0
					sim.step(input if i==0 else 0,input if i==1 else 0)
					if sim.freeze: break
				assert(sim.freeze>0)
			var start = sim.tick
			var hits = 0
			var snap = 0
			for n in 240:
				var attack = Fight.SUPER_ONE if n==0 else 0
				var block = Fight.DOWN | (Fight.LEFT if v.face==1 else Fight.RIGHT) if mode=="guard" else 0
				sim.step(attack if i==0 else block,attack if i==1 else block)
				if n<30: assert(sim.tick==start and sim.charge==30-n)
				view.motion_audio.update(sim)
				view.sparks.advance(sim.impacts,sim.dust_events)
				for h in sim.impacts:
					assert(h.blocked==(mode=="guard"),mode+str(h))
					hits+=1
					if not h.blocked: assert(f.hits==hits+int(mode=="cancel"))
				if capture and mode=="hit" and snap<3 and n==[14,25,32][snap]:
					await process_frame
					await RenderingServer.frame_post_draw
					var img = root.get_texture().get_image()
					img.resize(480,270)
					sheet.blit_rect(img,Rect2i(0,0,480,270),Vector2i(i*480,snap*270))
					snap+=1
			assert(hits==5-i,str([i,mode,hits]))
			assert(f.action=="Idle")
	if capture: sheet.save_png("res://.godot/supers.png")
	print("OK supers")
	quit()
