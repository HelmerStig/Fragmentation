extends SceneTree

const F=preload("res://fight.gd")
var sim=F.new()
var failures=0
var cases=0
var report

func setup(side,id):
	sim.lineup=[id,"Slave" if id=="KKK" else "KKK"]
	if side: sim.lineup.reverse()
	sim.reset_match()
	var f=sim.fighters[side]
	var v=sim.fighters[1-side]
	v.x=640+1352*f.face
	f.x=v.x-148*f.face

func step(side,a,b):
	sim.step(a if side==0 else b,b if side==0 else a)

func verify(ok,details):
	cases+=1
	if not ok:
		failures+=1
		if failures<=15: print("FAIL ",details)

func recovery(side,id,kind,answer):
	setup(side,id)
	var v=sim.fighters[1-side]
	var away=F.RIGHT if side==0 else F.LEFT
	var sweep=kind.begins_with("sweep")
	var dizzy=kind.ends_with("dizzy")
	if dizzy: v.stun_meter=99
	var attack=F.DOWN|F.HEAVY_KICK if sweep else F.MEDIUM
	var saw_down=false
	var saw_wake=false
	var stunned=0
	var free=-1
	var response=""
	for frame in 450:
		var ready=sim.freeze==0 and ((v.action in F.REACTIONS and v.stun==1) or (v.action=="WakeUp" and v.age+1>=sim.clip(v).duration_ticks))
		var input=away|F.DOWN if kind=="block" else 0
		if ready:
			free=sim.tick+1
			input=0 if dizzy else answer
		if v.action=="Dizzy":
			stunned+=1
			if answer==F.PUNCH and stunned%2==1: input=F.PUNCH
		step(side,attack if frame==0 else 0,input)
		if v.action=="Grounded": saw_down=true
		if v.action=="WakeUp": saw_wake=true
		if ready: response=v.action
		if free>=0 and (not dizzy or v.action=="Idle"): break
	var ok=free>=0 and (not sweep or (saw_down and saw_wake))
	if dizzy:
		ok=ok and response=="Dizzy" and v.action=="Idle" and v.stun_meter==0 and v.dizzy_ticks==0 and stunned==(150 if answer==0 else 60)
	else:
		var expected="Parry" if answer in [F.DEFLECT,F.PARRY] else ("Jump" if answer==F.JUMP else "Crouch")
		ok=ok and response==expected and (expected!="Parry" or v.drive==580)
	verify(ok,[side,id,kind,answer,free,response,stunned,v.drive])
	report.store_csv_line(PackedStringArray([id,str(side+1),kind,str(answer),str(free),response,str(stunned)]))

func pressure(side,id,button,defense,advance=true):
	setup(side,id)
	var f=sim.fighters[side]
	var v=sim.fighters[1-side]
	var toward=F.RIGHT if side==0 else F.LEFT
	var best=0
	var lock=0
	var longest=0
	var recoveries=0
	var dizzy_entries=0
	var was_dizzy=false
	var contacts=0
	var defended=0
	var jumps=0
	var last_jump=false
	var queue=[]
	for frame in 1800:
		# Keep match physics and meter rules but prevent KO ending the stress test.
		v.hp=100
		var attack=0
		if not queue.is_empty(): attack=queue.pop_front()
		elif sim.freeze==0:
			if advance and absf(f.x-v.x)>155: attack=toward
			elif f.action in F.WALK+["Idle","Crouch"] or (f.action in F.NORMALS and f.age+1>=sim.clip(f).duration_ticks):
				attack=F.PUNCH if button<=0 else button
		var input=0
		if contacts and sim.freeze==0:
			var ready=v.action in F.WALK+["Idle","Crouch","Parry"] or (v.action in F.REACTIONS and v.stun==1) or (v.action=="WakeUp" and v.age+1>=sim.clip(v).duration_ticks)
			if defense=="guard": input=toward|F.DOWN
			if ready and defense=="deflect": input=F.DEFLECT
			if ready and defense=="jump": input=F.JUMP
		step(side,attack,input)
		if v.action in F.JUMPS and not last_jump: jumps+=1
		last_jump=v.action in F.JUMPS
		for h in sim.impacts:
			contacts+=1
			if h.blocked: defended+=1
			if button==0 and not h.blocked:
				match f.hits:
					1: queue=[F.MEDIUM]
					2: queue=[F.HEAVY] if id=="KKK" else [F.DOWN,toward|F.HEAVY]
					3: queue=[F.DOWN,toward|F.MEDIUM] if id=="KKK" else [F.PUNCH]
			elif button<0 and f.action=="StandingLightPunch": queue=[-button]
			elif button==F.PUNCH and f.lights<3: queue=[F.PUNCH]
		best=maxi(best,f.hits)
		var trapped=v.action in F.REACTIONS+F.DOWN_SEQUENCE+["Dizzy"]
		if v.action=="Dizzy" and not was_dizzy: dizzy_entries+=1
		was_dizzy=v.action=="Dizzy"
		if lock>0 and not trapped: recoveries+=1
		lock=lock+1 if trapped else 0
		longest=maxi(longest,lock)
		if sim.tick>=600: break
	# A passive fighter can eat a second full combo while dizzy. Check actual
	# releases as well as the longest uninterrupted sequence of recovery states.
	var ok=sim.tick>=600 and contacts>=2 and best<=12 and sim.round_over==""
	if not advance:
		# Once out of range, repeated whiffs cannot generate more recoveries.
		ok=ok and recoveries>=1 and lock==0 and v.action=="Idle" and absf(v.x-f.x)>148
	elif defense=="none": ok=ok and recoveries>=2 and (longest<300 or (dizzy_entries>0 and longest<360))
	else: ok=ok and longest<300
	if button in [F.MEDIUM,F.DOWN|F.MEDIUM] and defense!="jump" and advance: ok=ok and best==1
	if defense in ["deflect","guard"]: ok=ok and defended>0
	if defense=="jump": ok=ok and jumps>0
	verify(ok,[side,id,button,defense,contacts,defended,jumps,best,longest])
	return [id,str(side+1),str(button),defense,str(contacts),str(defended),str(jumps),str(best),str(longest),str(recoveries),str(dizzy_entries),str(advance)]

func _initialize():
	sim.stage_extension=840
	sim.training_mode=true
	sim.match_rules=true
	report=FileAccess.open("res://.godot/recovery.csv",FileAccess.WRITE)
	report.store_csv_line(PackedStringArray(["attacker","slot","setup","input","tick","response","dizzy"]))
	var out=FileAccess.open("res://.godot/pressure.csv",FileAccess.WRITE)
	out.store_csv_line(PackedStringArray(["attacker","slot","button","defense","contacts","defended","jumps","best","longest","recoveries","dizzy_entries","advance"]))
	for side in 2:
		for id in ["KKK","Slave"]:
			for kind in ["hit","block","sweep"]:
				for answer in [F.DEFLECT,F.PARRY,F.JUMP,F.DOWN]: recovery(side,id,kind,answer)
			for kind in ["hit_dizzy","sweep_dizzy"]:
				for answer in [0,F.PUNCH]: recovery(side,id,kind,answer)
			# Negative buttons cancel a jab into a medium, then repeat at recovery.
			var patterns=[0,-F.MEDIUM,-F.MEDIUM_KICK,-(F.DOWN|F.MEDIUM),-(F.DOWN|F.MEDIUM_KICK)]
			for key in [F.PUNCH,F.MEDIUM,F.HEAVY,F.LIGHT_KICK,F.MEDIUM_KICK,F.HEAVY_KICK]:
				patterns.append_array([key,F.DOWN|key])
			for button in patterns:
				for defense in ["none","guard","deflect","jump"]:
					out.store_csv_line(PackedStringArray(pressure(side,id,button,defense)))
				if button in [F.MEDIUM,F.DOWN|F.MEDIUM] or button<0:
					out.store_csv_line(PackedStringArray(pressure(side,id,button,"none",false)))
	out.close()
	report.close()
	print("Pressure cases ",cases," failures ",failures)
	quit(int(failures>0))
