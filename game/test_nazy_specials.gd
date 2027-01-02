extends SceneTree
const F = preload("res://fight.gd")
var sim = F.new()
var failures = 0
var cases = 0

func _initialize():
	sim.training_mode = true
	sim.match_rules = true
	sim.stage_extension = 840
	for rival in ["Slave","KKK"]:
		for side in 2:
			sim.lineup = ["Nazy",rival] if side==0 else [rival,"Nazy"]
			for index in 9:
				for mode in ["hit","guard","parry","miss","interrupt"]:
					check(side,index,mode)
				if index>=6: check(side,index,"air")
	print("Audit specials ", cases," failures ",failures)
	quit(int(failures>0))

func check(side,index,mode):
	cases += 1
	sim.reset_match()
	var f = sim.fighters[side]
	var v = sim.fighters[1-side]
	var move = F.SPECIALS.Nazy[index]
	var track = sim.clips["Nazy/"+move]
	var gap = 148 if mode=="interrupt" else 210
	if mode=="miss": gap = 870
	f.x = 640-f.face*gap/2
	v.x = 1280-f.x
	var forward = F.RIGHT if side==0 else F.LEFT
	var back = F.LEFT if side==0 else F.RIGHT
	var punch = [F.PUNCH,F.MEDIUM,F.HEAVY][index%3]
	var dir = back if index in [3,4,5] else forward
	var seq = [F.DOWN,F.DOWN|dir,dir|punch] if index<6 else [forward,F.DOWN,F.DOWN|forward|punch]
	var ticks = []
	var started = false
	var error = ""
	for t in 260:
		var a = seq[t] if t<seq.size() else 0
		var b = 0
		if mode=="guard": b = forward|F.DOWN
		if mode=="parry": b = F.DEFLECT
		if mode=="interrupt" and t==8: b = F.PUNCH
		if mode=="miss" and index<3 and f.action==move and f.age==track.impact_tick-17: b=F.JUMP
		if mode=="air" and t==5: b=F.JUMP
		sim.step(a if side==0 else b,b if side==0 else a)
		if f.action==move: started = true
		for h in sim.impacts:
			if h.target==side: continue
			ticks.append(float(f.age))
			if mode=="air" and ticks.size()==1 and not h.anti_air: error="air"
			if h.get("special","")!=move: error="wrong attack"
			if h.blocked!=(mode in ["guard","parry"]): error="guard"
			if h.get("parried",false)!=(mode=="parry"): error="deflect"
	var expected = []
	if mode not in ["miss","interrupt"]:
		for h in track.hits: expected.append(h.at_tick)
	if not started or ticks!=expected or f.action!="Idle" or (v.hp<100)!=(mode in ["hit","air"]) or error:
		failures+=1
		print("FAIL ",[move,side,mode,started,ticks,expected,f.action,v.hp,error])
