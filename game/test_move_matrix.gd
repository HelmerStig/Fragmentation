extends SceneTree

const F=preload("res://fight.gd")
const BUTTONS=[F.PUNCH,F.MEDIUM,F.HEAVY,F.LIGHT_KICK,F.MEDIUM_KICK,F.HEAVY_KICK]
const RANGE_BY_MOVE={"Purification":520,"Hellfire":200,"SpectralMarch":395,"PhantomKick":520,"ChainHook":490,"ChainUppercut":490,"IronCyclone":180,"GroundBreaker":330}
var sim=F.new()
var failures=0
var cases=0
var mirror={}
var report

func check_case(side,corner,move,mode,power):
	sim.reset_match()
	var f=sim.fighters[side]
	var v=sim.fighters[1-side]
	var normal=F.NORMALS.find(move)
	var tier=F.RULES[f.id].SUPER_NAMES.find(move)+1
	var grab=move in ["Throw","BackThrow"]
	var air=move in F.AIR_NORMALS
	var forward=F.RIGHT if side==0 else F.LEFT
	var back=F.LEFT if side==0 else F.RIGHT
	var gap=RANGE_BY_MOVE.get(move,185 if tier else 148)
	if mode in ["miss","range","early","late"]: gap=1024
	v.x=640+f.face*(1352 if corner else gap/2)
	f.x=v.x-f.face*gap
	f.meter=300.
	if mode=="ko": v.hp=1
	var command=[]
	if normal>=0:
		if air:
			command.resize(38-int(sim.clips[f.id+"/"+move].impact_tick))
			command.fill(0)
			command[0]=F.JUMP
			command[-1]=BUTTONS[normal%6]
		else:
			command=[BUTTONS[normal%6]|(F.DOWN if normal>=6 else 0)]
	elif grab: command=[F.PUNCH|F.LIGHT_KICK|(back if move=="BackThrow" else 0)]
	elif tier: command=F.super_sequence(f.face,F.SUPER_CHORDS[tier-1])
	else:
		var dir=back if move in ["Hellfire","IronCyclone","GroundBreaker"] else forward
		var kick=move in ["SpectralMarch","PhantomKick","GroundBreaker"]
		command=[F.DOWN,F.DOWN|dir,dir|BUTTONS[power+(3 if kick else 0)]]
	var started=false
	var hits=0
	var blocks=0
	var problem=""
	var follow=false
	var frames=0
	var jumped=false
	for t in 500:
		frames=t+1
		var atk=command[t] if t<command.size() else 0
		if move=="PhantomKick" and f.action=="SpectralMarch" and f.clock==22: atk=F.MEDIUM_KICK
		if move=="ChainUppercut" and f.grab and not follow:
			atk=F.PUNCH
			follow=true
		var guard=0
		if mode=="guard":
			if air: guard=forward if sim.tick>=36 else 0
			else:
				guard=F.RIGHT if v.face==-1 else F.LEFT
				if grab or move=="GroundBreaker" or normal>=0 or tier: guard|=F.DOWN
		if mode in ["miss","early","late"] and move=="Purification" and sim.shots.size() and v.action=="Idle" and not hits:
			var shot=sim.shots[0]
			var offset={"miss":0,"early":16,"late":-16}[mode]
			var travel=F.shot_x(shot.merged({"age":shot.age+24+offset},true))
			if (v.x-travel)*f.face<=19*9: guard=F.JUMP|back
		sim.step(atk if side==0 else guard,guard if side==0 else atk)
		if v.action in F.JUMPS: jumped=true
		if f.action==move or (grab and f.throw_tick>=0): started=true
		if f.action in F.SPECIALS[f.id] and f.power!=power: problem="strength"
		if move=="ChainUppercut" and mode!="hit" and f.action=="ChainHook": started=true
		for h in sim.impacts:
			if h.target!=1-side: problem="wrong target"
			if h.blocked: blocks+=1
			else: hits+=1
		if absf(f.x-640)>1352 or absf(v.x-640)>1352: problem="outside"
		if sim.round_over!="": break
		if t>command.size()+8 and f.action=="Idle" and sim.shots.is_empty() and v.action in ["Idle","Crouch","WalkBackward"] and sim.throws.owner<0: break
	if not started: problem+=" start"
	if move=="Purification" and mode in ["miss","early","late"] and not jumped: problem+=" jump"
	if tier and f.meter!=300-tier*100: problem+=" meter"
	if mode=="ko":
		if sim.round_winner!=side or not sim.cinematic_ko: problem+=" KO"
	elif f.action!="Idle" or v.action not in ["Idle","Crouch","WalkBackward"] or v.carrier!=-1 or sim.throws.owner>=0 or sim.shots: problem+=" recovery"
	if mode=="miss" or move=="SpectralMarch":
		if hits+blocks or v.hp!=100: problem+=" miss"
	elif mode=="guard" and not grab:
		if hits or not blocks or v.hp!=100: problem+=" guard"
	elif not hits or v.hp>=100 or blocks: problem+=" hit"
	if move=="ChainUppercut" and mode=="hit" and hits!=2: problem+=" follow"
	var key=str([f.id,corner,move,mode,power])
	var result=[hits,blocks,v.hp,f.meter]
	if mirror.has(key) and mirror[key]!=result: problem+=" mirror "+str(mirror[key])
	mirror[key]=result
	report.store_csv_line(PackedStringArray([f.id,str(side+1),str(corner),move,mode,str(power) if move in F.SPECIALS[f.id] else "-",str(hits),str(blocks),str(v.hp),str(f.meter),str(frames),problem if problem else "OK"]))
	cases+=1
	if problem:
		failures+=1
		if failures<=45: print("FAIL ",side,key,problem,result," ",f.action," ",v.action)

func check_combo(side,corner):
	sim.reset_match()
	var f=sim.fighters[side]
	var v=sim.fighters[1-side]
	v.x=640+f.face*(1352 if corner else 74)
	f.x=v.x-f.face*148
	var forward=F.RIGHT if side==0 else F.LEFT
	var queue=[F.PUNCH]
	var damage=[]
	var continuous=true
	var frames=0
	for frame in 200:
		frames=frame+1
		var input=queue.pop_front() if queue else 0
		sim.step(input if side==0 else 0,input if side else 0)
		for hit in sim.impacts:
			damage.append(hit.damage)
			continuous=continuous and f.hits==damage.size()
			match damage.size():
				1: queue=[F.MEDIUM]
				2: queue=[F.HEAVY] if f.id=="KKK" else [F.DOWN,forward|F.HEAVY]
				3: queue=[F.DOWN,forward|F.MEDIUM] if f.id=="KKK" else [F.PUNCH]
		if frame>10 and not queue and not sim.shots and f.action=="Idle" and v.action=="Idle": break
	var expected=[4,6,9,8] if f.id=="KKK" else [4,6,6,8]
	cases+=1
	var passed=continuous and damage==expected and f.action=="Idle" and v.action=="Idle" and v.hp==100-expected.reduce(func(a,b):return a+b)
	report.store_csv_line(PackedStringArray([f.id,str(side+1),str(corner),"Combo","hit","-",str(damage.size()),"0",str(v.hp),str(f.meter),str(frames),"OK" if passed else "FAIL"]))
	if not passed:
		failures+=1
		print("FAIL combo ",[f.id,side,corner,damage,v.hp])

func _initialize():
	report=FileAccess.open("res://.godot/move_matrix.csv",FileAccess.WRITE)
	report.store_csv_line(PackedStringArray(["fighter","player","corner","move","scenario","strength","hits","blocks","target_hp","meter","frames","result"]))
	sim.stage_extension=840
	sim.training_mode=true
	sim.match_rules=true
	for side in 2:
		for id in ["KKK","Slave"]:
			sim.lineup=[id,"Slave" if id=="KKK" else "KKK"]
			if side: sim.lineup.reverse()
			for corner in [false,true]:
				check_combo(side,corner)
				for move in F.NORMALS+F.SPECIALS[id]+F.RULES[id].SUPER_NAMES+["Throw","BackThrow"]:
					for power in (3 if move in F.SPECIALS[id] else 1):
						for mode in ["hit","guard","miss"]:
							var full_screen=move in ["Inferno","Tempest"]
							check_case(side,corner,move,"range" if full_screen and mode=="miss" else mode,power)
						if move in F.LEVEL_THREE: check_case(side,corner,move,"ko",power)
						if move=="Purification":
							for timing in ["early","late"]: check_case(side,corner,move,timing,power)
	report.close()
	print("Audit ",cases," failures ",failures)
	quit(int(failures>0))
