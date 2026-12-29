extends SceneTree

const F=preload("res://fight.gd")
const Commands=preload("res://command_fixture.gd")
var last=0
var samples=[]
var scene=""
var csv
var load_ms=0.
var view
var sim
var live_ticks=0
var args=OS.get_cmdline_user_args()
var bots=[preload("res://cpu_controller.gd").new(),preload("res://cpu_controller.gd").new()]

func _init():
	run.call_deferred()

func mark():
	var now=Time.get_ticks_usec()
	var ms=(now-last)/1000.
	samples.append(ms)
	if ms>1000./60. and "--live" in args:
		print("SLOW ",scene," ",live_ticks," ",ms," ms ",sim.fighters[0].action," / ",sim.fighters[1].action)
	last=now

func summary(label):
	var sorted=samples.duplicate()
	sorted.sort()
	var total=0.
	var slow=0
	for ms in samples:
		total+=ms
		if ms>1000./60.: slow+=1
	var n=samples.size()
	var row=[scene,label,n,roundi(n*1000./total),snappedf(total/n,.01),
		sorted[ceili(.95*n)-1],sorted[-1],slow,
		roundi(Performance.get_monitor(Performance.RENDER_TEXTURE_MEM_USED)/1048576.),
		roundi(Performance.get_monitor(Performance.MEMORY_STATIC)/1048576.),
		int(Performance.get_monitor(Performance.RENDER_TOTAL_DRAW_CALLS_IN_FRAME)),
		load_ms,root.size.x,root.size.y]
	print(row)
	csv.store_csv_line(PackedStringArray(row))
	csv.flush()
	samples.clear()
	last=Time.get_ticks_usec()

func reset_bots():
	sim.reset_match()
	for i in 2:
		bots[i].reset()
		bots[i].rng.seed=50+i

func fight_tick():
	view.drive_age=mini(24,view.drive_age+1)
	view.deflect_age=mini(25,view.deflect_age+1)
	view.apply_controls(bots[0].buttons(sim,0,4),bots[1].buttons(sim,1,4))
	view.record_combat_frame()
	live_ticks+=1

func live_test(crt):
	current_scene.set_crt(crt)
	reset_bots()
	live_ticks=0
	last=Time.get_ticks_usec()
	physics_frame.connect(fight_tick)
	while live_ticks<1200:
		await RenderingServer.frame_post_draw
		mark()
	physics_frame.disconnect(fight_tick)
	summary("live_crt" if crt else "live_clean")

func run():
	var menu=root.get_node("ToolsMenu")
	if DisplayServer.get_name()=="headless":
		quit(1)
		return
	if "--wide" in args:
		root.mode=Window.MODE_WINDOWED
		await process_frame
		root.size=Vector2i(1920,1080)
		await process_frame
	print(RenderingServer.get_video_adapter_name()," ",root.size)
	var file="performance_live" if "--live" in args else "performance"
	if "--wide" in args: file+="_wide"
	csv=FileAccess.open("res://.godot/"+file+".csv",FileAccess.WRITE)
	csv.store_csv_line(PackedStringArray(["scene","phase","frames","fps","mean_ms","p95_ms","max_ms","over_budget","texture_MiB","static_MiB","draw_calls","load_ms","width","height"]))
	menu.mode="versus"
	root.set_meta("stage_crt",true)
	root.set_meta("stage_native",true)
	root.set_meta("stage_muted",true)
	root.set_meta("stage_help","--live" not in args)
	for path in [menu.NIGHT,menu.DAY]:
		scene=path.get_file()
		var start=Time.get_ticks_usec()
		menu.open_scene(path)
		while menu.loading: await process_frame
		if not current_scene or current_scene.scene_file_path!=path:
			quit(1)
			return
		view=current_scene.fighters
		view.set_physics_process(false)
		view.intro.stop()
		sim=view.sim
		await RenderingServer.frame_post_draw
		load_ms=(Time.get_ticks_usec()-start)/1000.
		print("LOAD ",scene," ",load_ms," ms ",current_scene.prepared.size)
		for frame in 90: await RenderingServer.frame_post_draw
		if "--capture" in args:
			var image=root.get_texture().get_image()
			image.resize(960,roundi(960.*image.get_height()/image.get_width()))
			image.save_png("res://.godot/perf_"+scene+".png")
		if "--live" in args:
			await live_test(true)
			await live_test(false)
			continue
		for crt in [true,false]:
			current_scene.set_crt(crt)
			reset_bots()
			last=Time.get_ticks_usec()
			for frame in 360:
				fight_tick()
				await RenderingServer.frame_post_draw
				mark()
			summary("fight_crt" if crt else "fight_clean")
		current_scene.set_crt(true)
		for side in 2:
			sim.reset_match()
			sim.wins[side]=F.WINS_TO_MATCH-1
			sim.fighters[side].meter=300
			sim.fighters[1-side].hp=1
			last=Time.get_ticks_usec()
			var cmd=Commands.super_input(sim,side,F.SUPER_THREE)
			view.apply_controls(cmd if side==0 else 0,cmd if side else 0)
			view.record_combat_frame()
			for frame in 550:
				await RenderingServer.frame_post_draw
				mark()
				if sim.round_over!="": break
				view._physics_process(1./60.)
			assert(sim.cinematic_ko and sim.match_winner==side)
			summary(F.LEVEL_THREE[side])
			for frame in 190:
				if not current_scene.victory.visible: view._physics_process(1./60.)
				await RenderingServer.frame_post_draw
				mark()
			assert(current_scene.victory.visible)
			summary("KO_"+sim.lineup[side])
			if "--capture" in args:
				var shot=root.get_texture().get_image()
				shot.resize(960,roundi(960.*shot.get_height()/shot.get_width()))
				shot.save_png("res://.godot/perf_"+scene+"_"+sim.lineup[side]+".png")
				last=Time.get_ticks_usec()
			current_scene.victory.rematch()
			view.set_physics_process(false)
			for frame in 90:
				view._physics_process(1./60.)
				await RenderingServer.frame_post_draw
				mark()
			summary("rematch_"+sim.lineup[side])
	csv.close()
	print("OK performance")
	quit()
