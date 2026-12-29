extends SceneTree
const Commands=preload("res://command_fixture.gd")
const Fight = preload("res://fight.gd")
func _init():
	run.call_deferred()

func run():
	var args = OS.get_cmdline_user_args()
	var stage = load("res://mississippi.tscn" if "--night" in args else "res://cotton_field.tscn").instantiate()
	root.add_child(stage)
	var view = stage.fighters
	view.set_physics_process(false)
	view.intro.stop()
	var sim = view.sim
	var frames = [[18,43,76,101,153,170,174,213,228,237,259,279],[36,55,88,126,150,176,223,248,264,275,282,308]]
	var sheet = Image.create(1280,1080,false,Image.FORMAT_RGBA8)
	if "--haul" in args:
		frames[1] = [70,76,82,86,88,90,92,94,98,102,106,109]
		sheet = Image.create(1280,2160,false,Image.FORMAT_RGBA8)
	for i in 2:
		for mode in ["hit","block","miss","reverse","cancel"]:
			sim.reset()
			view.motion_audio.reset()
			view.sparks.clear()
			var f = sim.fighters[i]
			var v = sim.fighters[1-i]
			if mode=="miss": v.x = f.x+f.face*970
			if mode=="reverse":
				f.face *= -1
				v.face *= -1
				f.x = 1280-f.x
				v.x = 1280-v.x
			if mode=="cancel":
				for n in 240:
					var input = Commands.super_input(sim,i,Fight.SUPER_TWO) if n==0 else 0
					sim.step(input if i==0 else 0,input if i==1 else 0)
					if f.super_finish: break
				assert(sim.can_cancel_super(f,3))
			var hits = 0
			var snap = 0
			for n in 530:
				var attack = Commands.super_input(sim,i,Fight.SUPER_THREE) if n==0 else 0
				var block = (Fight.LEFT if v.face==1 else Fight.RIGHT)|Fight.DOWN if mode=="block" else 0
				sim.step(attack if i==0 else block,attack if i==1 else block)
				if n==0: assert(f.action==Fight.LEVEL_THREE[i])
				view.motion_audio.update(sim)
				view.sparks.advance(sim.impacts,sim.dust_events)
				for h in sim.impacts:
					hits+=1
					assert(h.blocked==(mode=="block"))
				if mode in ["block","miss"]: assert(not f.get("super_contact",false))
				if "--capture" in args and mode=="hit" and snap<12 and f.age==frames[i][snap]:
					await process_frame
					await RenderingServer.frame_post_draw
					var img = root.get_texture().get_image()
					if "--haul" in args:
						img.resize(640,360)
						sheet.blit_rect(img,Rect2i(0,0,640,360),Vector2i(snap%2*640,snap/2*360))
					else:
						img.resize(320,180)
						sheet.blit_rect(img,Rect2i(0,0,320,180),Vector2i((i*2+snap%2)*320,snap/2*180))
					snap+=1
			print(i," ",mode," ",hits)
			assert(hits=={"miss":0,"block":1}.get(mode,[4,10][i]))
			assert(f.action=="Idle" and v.y==0)
	if "--capture" in args: sheet.save_png("res://.godot/cinema.png")
	view.motion_audio.reset()
	stage.queue_free()
	await process_frame
	await process_frame
	print("OK cinema")
	quit()
