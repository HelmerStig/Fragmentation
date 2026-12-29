extends SceneTree
const Commands=preload("res://command_fixture.gd")
const Fight=preload("res://fight.gd")

func _init():
	run.call_deferred()

func run():
	var menu=root.get_node("ToolsMenu")
	menu.mode="versus"
	for pair in [["KKK","KKK"],["Slave","Slave"],["Slave","KKK"]]:
		menu.lineup=pair
		var stage=load("res://cotton_field.tscn").instantiate()
		root.add_child(stage)
		var view=stage.fighters
		view.set_physics_process(false)
		view.intro.stop()
		var sim=view.sim
		assert(view.sprites[1].material.get_shader_parameter("alternate")==(pair[0]==pair[1]))
		for i in 2:
			for command in [Fight.PUNCH|Fight.LIGHT_KICK,Fight.PUNCH|Fight.LIGHT_KICK|(Fight.LEFT if i==0 else Fight.RIGHT),Fight.SUPER_ONE,Fight.SUPER_TWO,Fight.SUPER_THREE]:
				sim.reset_match()
				var f=sim.fighters[i]
				var v=sim.fighters[1-i]
				assert(f.id==pair[i] and v.id==pair[1-i])
				f.meter=300.
				f.x=554 if i==0 else 726
				v.x=1280-f.x
				for tick in 520:
					var action=command if tick==0 else 0
					if action in Fight.SUPER_CHORDS: action=Commands.super_input(sim,i,action)
					sim.step(action if i==0 else 0,action if i==1 else 0)
					if sim.throws.owner>=0:
						for j in 2: assert(sim.throws.pose(sim,j).has("region"))
					if tick%8==0: view._process(0.)
				assert(v.hp<100 and f.hp==100,str([pair,i,command,v.hp]))
		stage.free()
		print("OK lineup ",pair)
	quit()
