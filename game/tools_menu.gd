extends Node

func _input(event):
	if not event is InputEventKey or not event.pressed or event.echo:
		return
	var scene = get_tree().current_scene
	if not scene:
		return
	var day="res://cotton_field.tscn"
	var night="res://mississippi.tscn"
	if scene.scene_file_path in [day,night]:
		if event.keycode==KEY_TAB:
			get_viewport().set_input_as_handled()
			get_tree().change_scene_to_file(day if scene.scene_file_path==night else night)
			return
		if event.keycode==KEY_F7: get_tree().root.set_meta("stage_path",scene.scene_file_path)
	var editing = scene.scene_file_path == "res://boxes.tscn"
	if event.keycode == KEY_F7 or (editing and event.keycode == KEY_ESCAPE):
		get_viewport().set_input_as_handled()
		if editing:
			scene.close_editor()
		else:
			get_tree().change_scene_to_file("res://boxes.tscn")
