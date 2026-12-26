extends SceneTree
const Fight = preload("res://fight.gd")

func _init():
	run.call_deferred()

func run():
	for scene in ["cotton_field","mississippi"]:
		var stage = load("res://"+scene+".tscn").instantiate()
		root.add_child(stage)
		stage.prepared.size = Vector2i(1280,720)
		var view = stage.fighters
		view.set_physics_process(false)
		view.intro.stop()
		var sim = view.sim
		for direction in [-1,1]:
			sim.reset()
			stage.follow_x = 0.
			var input = Fight.LEFT if direction<0 else Fight.RIGHT
			for t in 360:
				sim.step(input,input)
				stage._process(1./60.)
				for f in sim.fighters:
					assert(f.x-stage.follow_x>=127.99 and f.x-stage.follow_x<=1152.01)
			view._process(0.)
			print(scene," ",direction," camera ",stage.camera.position.x)
			assert(stage.follow_x*direction>800 and stage.camera.position.x*direction>4.)
		sim.reset()
		for t in 200: sim.step(Fight.LEFT,0)
		assert(sim.fighters[1].x==896 and sim.fighters[0].x==-128)
		stage.free()
	print("OK stage scroll")
	quit()
