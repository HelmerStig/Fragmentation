extends Node

const DAY = "res://cotton_field.tscn"
const NIGHT = "res://mississippi.tscn"
const EDITOR = "res://boxes.tscn"
const TITLES = {DAY:"Campo di cotone", NIGHT:"Mississippi Night", EDITOR:"Editor hitbox"}
var loading = false
var overlay = preload("res://loading_screen.gd").new()
var destination = ""
var mode = "debug"
var cpu_slot = -1
var lineup = ["KKK","Slave"]
var difficulty = 3
var return_row = -1
var return_select = {}
var pads=preload("res://local_pads.gd").new()

func reopen_versus(stage,arena_only):
	var ids=stage.fighters.sim.lineup.duplicate()
	if stage.fighters.swapped: ids.reverse()
	return_select={"ids":ids,"cpu":cpu_slot,"level":difficulty,"arena":int(not stage.night),"arena_only":arena_only}
	mode="versus"
	go_home()

func go_home():
	return_row = {"story":0,"versus":1,"guide":2,"training":3,"debug":5}.get(mode,0)
	mode = "debug"
	cpu_slot = -1
	get_tree().change_scene_to_file("res://boot.tscn")

func _ready():
	Input.joy_connection_changed.connect(_pad_changed)
	for device in Input.get_connected_joypads(): _pad_changed(device,true)
	add_child(overlay)
	if "--verify-demo" in OS.get_cmdline_user_args():
		verify_demo.call_deferred()

func verify_demo():
	var tree=get_tree()
	for arena in 2:
		for frame in 15: await tree.process_frame
		var boot=tree.current_scene
		boot.page="main"
		boot.row=1
		boot.choose()
		boot.versus.confirm(0)
		boot.versus.confirm(1)
		boot.versus.advance(1.2)
		boot.versus.arena=arena
		boot.versus.navigate(InputEventKey.new(),KEY_ENTER)
		boot.versus.advance(2.3)
		var target=NIGHT if arena==0 else DAY
		var deadline=Time.get_ticks_msec()+30000
		while loading or not tree.current_scene or tree.current_scene.scene_file_path!=target:
			if Time.get_ticks_msec()>deadline:
				push_error("Timeout "+target)
				tree.quit(1)
				return
			await tree.process_frame
		var view=tree.current_scene.fighters
		view.intro.stop()
		for frame in 90: await tree.physics_frame
		if view.sim.tick<=0 or view.sim.lineup!=["KKK","Slave"]:
			tree.quit(1)
			return
		print("OK demo ",target)
		go_home()
		await tree.scene_changed
	tree.quit()

func _pad_changed(device,connected):
	pads.connection(device,connected,Input.get_joy_guid(device) if connected else "")

func collect_assets(folder,paths):
	for filename in ResourceLoader.list_directory(folder):
		var path = folder.path_join(filename)
		if filename.ends_with("/"):
			if path.trim_suffix("/") in ["res://generated/cotton","res://generated/night"]:
				if filename!=("night/" if destination==NIGHT else "cotton/"): continue
			collect_assets(path,paths)
		elif filename.get_extension() in ["png","wav"]:
			paths.append(path)

func open_scene(path):
	if loading or not TITLES.has(path): return
	loading = true
	destination = path
	var tree = get_tree()
	var previous = tree.current_scene
	var old_mode = previous.process_mode if previous else Node.PROCESS_MODE_INHERIT
	if previous: previous.process_mode = Node.PROCESS_MODE_DISABLED
	var boot = previous and previous.scene_file_path=="res://boot.tscn"
	overlay.begin(TITLES[path],path==NIGHT,boot,path==EDITOR)
	await tree.process_frame
	await tree.process_frame
	var paths = [path]
	if path!=EDITOR: collect_assets("res://generated",paths)
	var pending = []
	var assets = {}
	var next = 0
	var failed = ""
	while next<paths.size() or not pending.is_empty():
		while next<paths.size() and pending.size()<10 and failed=="":
			var file = paths[next]
			next+=1
			if ResourceLoader.has_cached(file):
				assets[file] = load(file)
			elif ResourceLoader.load_threaded_request(file)==OK:
				pending.append(file)
			else: failed=file
		for file in pending.duplicate():
			var status = ResourceLoader.load_threaded_get_status(file)
			if status==ResourceLoader.THREAD_LOAD_IN_PROGRESS: continue
			pending.erase(file)
			var asset = ResourceLoader.load_threaded_get(file)
			if asset: assets[file]=asset
			else: failed=file
		overlay.progress = float(assets.size())/paths.size()
		if failed!="" and pending.is_empty(): break
		if not pending.is_empty() or next<paths.size(): await tree.process_frame
	if failed=="":
		overlay.status = "Preparazione scena"
		await tree.process_frame
		if tree.change_scene_to_packed(assets[path])==OK:
			await tree.scene_changed
			# Let the stage's nested viewports render before revealing the scene.
			await tree.process_frame
			await tree.process_frame
			overlay.finish()
			loading=false
			return
		failed=path
	push_error("Caricamento fallito: "+failed)
	if previous: previous.process_mode=old_mode
	overlay.error_file=failed.get_file()
	loading=false

func _input(event):
	if loading or overlay.error_file!="":
		get_viewport().set_input_as_handled()
		if not loading and event is InputEventKey and event.pressed and not event.echo:
			if event.keycode==KEY_ENTER: open_scene(destination)
			elif event.keycode==KEY_ESCAPE:
				if get_tree().current_scene.scene_file_path=="res://boot.tscn": get_tree().quit()
				else: overlay.finish()
		return
	if not event is InputEventKey or not event.pressed or event.echo:
		return
	var scene = get_tree().current_scene
	if not scene:
		return
	if scene.scene_file_path=="res://boot.tscn" or mode=="guide": return
	if scene.scene_file_path in [DAY,NIGHT]:
		if scene.victory and scene.victory.visible: return
		if event.keycode==KEY_TAB:
			get_viewport().set_input_as_handled()
			open_scene(DAY if scene.scene_file_path==NIGHT else NIGHT)
			return
		if event.keycode==KEY_F7: get_tree().root.set_meta("stage_path",scene.scene_file_path)
	var editing = scene.scene_file_path == EDITOR
	if event.keycode == KEY_F7 or (editing and event.keycode == KEY_ESCAPE):
		get_viewport().set_input_as_handled()
		if editing:
			scene.close_editor()
		else:
			open_scene(EDITOR)
