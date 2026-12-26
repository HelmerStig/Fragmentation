extends SceneTree

func _init():
	run.call_deferred()

func run():
	var sheet = Image.create(960,810,false,Image.FORMAT_RGBA8)
	for i in 2:
		var stage = load("res://mississippi.tscn" if i else "res://cotton_field.tscn").instantiate()
		root.add_child(stage)
		var view = stage.fighters
		view.set_physics_process(false)
		view.intro.stop()
		stage.set_process(false)
		var sim = view.sim
		for j in 3:
			sim.reset()
			var f = sim.fighters[0]
			f.x = 480
			sim.fighters[1].x = 800
			stage.manual_x = [3.65,0.,0.][j]
			stage.drift = -stage.manual_x*100
			if j:
				sim.change(f,"Hellfire" if j==2 else "Purification")
				f.age = 54 if j==2 else 44
			stage._process(1./60.)
			assert(stage.foliage_camera.transform==stage.camera.transform)
			await process_frame
			await RenderingServer.frame_post_draw
			await process_frame
			await RenderingServer.frame_post_draw
			var img = root.get_texture().get_image()
			img.resize(480,270)
			sheet.blit_rect(img,Rect2i(0,0,480,270),Vector2i(i*480,j*270))
			if j==0:
				var plants = stage.foliage.get_texture().get_image().get_used_rect()
				assert(plants.has_area() and plants.position.y>0)
				assert(stage.foliage_layer.get_index()>view.get_index())
				assert(stage.foliage_layer.get_index()<stage.air.get_index())
			else:
				for sprite in view.sprites:
					assert(sprite.material.get_shader_parameter("flame").z>0.)
		stage.free()
	sheet.save_png("res://.godot/plants.png")
	print("OK foreground")
	quit()
