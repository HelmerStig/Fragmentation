extends SceneTree

const Store=preload("res://capsules.gd")
const Fight=preload("res://fight.gd")

func _init():
	run.call_deferred()

func run():
	var path="res://.godot/editor-test-%d-%d/" % [OS.get_process_id(), Time.get_ticks_usec()]
	var editor=load("res://boxes.tscn").instantiate()
	root.add_child(editor)
	editor.store=Store.new(path)
	assert(editor.sprite)
	var indices = {}
	for i in editor.moves.size():
		var clip = editor.moves[i]
		var key = clip.character + "/" + clip.move
		assert(not indices.has(key), "Duplicate clip: " + key)
		indices[key] = i
	for fighter in ["KKK", "Slave"]:
		var count = indices.keys().filter(func(key): return key.begins_with(fighter + "/")).size()
		assert(count >= 53, "Incomplete moveset for %s: %d clips" % [fighter, count])
		for move in ["StandingLightPunch", "DriveImpact"]:
			var key = fighter + "/" + move
			assert(indices.has(key), "Missing clip: " + key)
	editor.select_move(editor.animation.get_item_index(indices["KKK/StandingLightPunch"]))
	editor.select_mode(1)
	editor.step_to(4)
	assert(editor.items().size()==1)
	editor.edit_value(45,4)
	editor.copy_next()
	assert(editor.items()[0].capsule[4]==45)
	assert(not editor.dirty, editor.status.text)
	editor.undo_edit()
	assert(editor.frame==4)
	editor.remove_part()
	editor.save()
	var sim=Fight.new()
	sim.boxes=Store.new(path)
	assert(sim.boxes.list(1,editor.clip,editor.current()).is_empty())
	sim.fighters[1].x=580
	sim.step(Fight.PUNCH,0)
	for i in 4:
		sim.step(0,0)
	assert(sim.fighters[1].hp==100)
	editor.restore()
	editor.select_mode(0)
	editor.add_part()
	editor.apply_all()
	editor.save()
	var saved=Store.new(path)
	assert(saved.list(0,editor.clip,editor.clip.frames[-1]).size()==4)
	assert(saved.list(1,editor.clip,editor.current()).size()==1)
	for name_id in Store.FILES:
		DirAccess.remove_absolute(ProjectSettings.globalize_path(path+name_id))
	DirAccess.remove_absolute(ProjectSettings.globalize_path(path))
	print("OK editor, save, copy, undo, reset, capsule contact")
	quit()
