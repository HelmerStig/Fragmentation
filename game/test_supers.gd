extends SceneTree
const Commands=preload("res://command_fixture.gd")
const Fight = preload("res://fight.gd")

func _init():
	run.call_deferred()

func check_late_hits(sim,i):
	# Start outside the first pillar or vortex. Only the advancing flames can connect.
	var cases = [[680,1],[810,2],[920,3],[980,-1]] if i==0 else [[790,4],[950,4]]
	for scenario in cases:
		sim.reset()
		var f = sim.fighters[i]
		var v = sim.fighters[1-i]
		v.x = f.x+f.face*scenario[0]
		var contacts = []
		for n in 275:
			var command = Commands.super_input(sim,i,Fight.SUPER_TWO) if n==0 else 0
			sim.step(command if i==0 else 0,command if i==1 else 0)
			for h in sim.impacts:
				contacts.append(h.super_index)
				if i==1 and scenario[0]==950: assert(f.age>112)
		var expected = [] if scenario[1]<0 else range(scenario[1],4+i)
		assert(contacts==expected,str([scenario,contacts,expected]))
		assert(v.carrier==-1)

func run():
	var stage = load("res://mississippi.tscn" if "--night" in OS.get_cmdline_user_args() else "res://cotton_field.tscn").instantiate()
	root.add_child(stage)
	var view = stage.fighters
	view.set_physics_process(false)
	view.intro.stop()
	var sim = view.sim
	var lv2 = OS.get_cmdline_user_args().has('--lv2')
	var second_half = OS.get_cmdline_user_args().has("--second")
	var capture = "--capture" in OS.get_cmdline_user_args()
	var sheet = Image.create(960,810,false,Image.FORMAT_RGBA8)
	for i in 2:
		if lv2:
			check_late_hits(sim,i)
			sim.reset()
			for n in 180:
				var command = Commands.super_input(sim,i,Fight.SUPER_ONE) if n==0 else 0
				sim.step(command if i==0 else 0,command if i==1 else 0)
				if sim.fighters[i].super_finish: break
			assert(sim.fighters[i].super_finish)
			var next=Commands.super_input(sim,i,Fight.SUPER_TWO)
			sim.step(next if i==0 else 0,next if i==1 else 0)
			assert(sim.fighters[i].action==Fight.LEVEL_TWO[i])
			for n in 210: sim.step(0,0)
			assert(sim.fighters[i].display_hits==9)
		for mode in ["hit","guard","cancel","corner"]:
			sim.reset()
			view.effects.update_fire()
			view.sparks.clear()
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
			for n in 295:
				var attack = Commands.super_input(sim,i,(Fight.SUPER_TWO if lv2 else Fight.SUPER_ONE)) if n==0 else 0
				var block = Fight.DOWN | (Fight.LEFT if v.face==1 else Fight.RIGHT) if mode=="guard" else 0
				sim.step(attack if i==0 else block,attack if i==1 else block)
				if n<Fight.CHARGE: assert(sim.tick==start and sim.charge==Fight.CHARGE-n)
				if n==Fight.CHARGE+16: assert(f.age==20)
				view.motion_audio.update(sim)
				view.effects.record_super_impacts(sim.impacts)
				view.effects.update_fire()
				view.sparks.advance(sim.impacts,sim.dust_events)
				if lv2 and mode=="hit" and f.action in Fight.LEVEL_TWO and f.age==85:
					assert(v.y>100 and v.carrier==i)
				for h in sim.impacts:
					assert(h.blocked==(mode=="guard"),mode+str(h))
					hits+=1
					if h.knock:
						assert((sim.freeze==Fight.FINISH_FREEZE[int(lv2)])==(mode!="guard"))
						if i==1 and not h.blocked: assert(v.vy==(17. if lv2 else 23.))
					if not h.blocked: assert(f.hits==hits+int(mode=="cancel"))
				if capture and mode=="hit" and snap<3 and (f.age>=([[59,99,120],[55,96,120]] if lv2 else [[36,98,107],[34,74,84]])[i][snap] if second_half else n==[11,20,26][snap]):
					await process_frame
					await RenderingServer.frame_post_draw
					var img = root.get_texture().get_image()
					img.resize(480,270)
					sheet.blit_rect(img,Rect2i(0,0,480,270),Vector2i(i*480,snap*270))
					snap+=1
			assert(hits==(4+i if lv2 else 5-i),str([i,mode,hits]))
			assert(f.action=="Idle")
	if capture: sheet.save_png("res://.godot/supers.png")
	view.motion_audio.reset()
	stage.queue_free()
	await process_frame
	await process_frame
	print("OK supers")
	quit()
