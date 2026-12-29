extends SceneTree

const F=preload("res://fight.gd")
const CPU=preload("res://cpu_controller.gd")
const IDS=["KKK","Slave"]

func stats():
	return {"moves":{}, "hits":{}, "damage":{}, "combos":[], "corner":0, "pressure":0,
		"longest":0, "parried":0, "perfect":0, "overload":0, "rounds":0}

func add(dict,key,n=1):
	dict[key]=dict.get(key,0)+n

func play(sim,level,pair,side):
	sim.lineup=["KKK","Slave"] if side==0 else ["Slave","KKK"]
	sim.reset_match()
	var bots=[CPU.new(),CPU.new()]
	var data={"KKK":stats(),"Slave":stats(),"times":[],"timeouts":0,"side":side,"pair":pair}
	for i in 2:
		bots[i].rng.seed=100000*level+2*pair+IDS.find(sim.lineup[i])
	var pressure=[0,0]
	var combo=[0,0]
	var count=[0,0]
	var frames=0
	for frame in 36000:
		if sim.round_over!="":
			sim.step(0,0)
			continue
		frames+=1
		var previous=[sim.fighters[0].action,sim.fighters[1].action]
		sim.step(bots[0].buttons(sim,0,level),bots[1].buttons(sim,1,level))
		for i in 2:
			var f=sim.fighters[i]
			var s=data[f.id]
			if previous[i]!=f.action and (f.action in F.SPECIALS[f.id] or f.action in F.RULES[f.id].SUPER_NAMES or f.action=="Parry"):
				add(s.moves,f.action)
			if not sim.events.is_empty():
				for event in ["rush","drive","overload"]:
					if event+"-"+f.id in sim.events: add(s.moves,event)
			var corner=absf(f.x-640)>=512+sim.stage_extension-100
			if corner: s.corner+=1
			if corner and (f.action in F.HIT_REACTIONS or f.action in ["Block","CrouchBlock"]):
				s.pressure+=1
				pressure[i]+=1
				s.longest=maxi(s.longest,pressure[i])
			else: pressure[i]=0
			if count[i]>0 and f.hits<=count[i] and (f.hits==0 or f.damage!=combo[i]):
				if count[i]>=2: s.combos.append([count[i],combo[i]])
			count[i]=f.hits
			combo[i]=f.damage
			if sim.round_over!="":
				if count[i]>=2: s.combos.append([count[i],combo[i]])
				count[i]=0
				pressure[i]=0
		for h in sim.impacts:
			if h.get("parried",false):
				var v=data[sim.lineup[h.target]]
				v.parried+=1
				if h.perfect: v.perfect+=1
			if h.blocked or h.get("damage",0)<=0: continue
			var a=data[sim.lineup[1-h.target]]
			var move=h.get("special","normal")
			if move=="Uppercut": move="ChainUppercut"
			if move=="DriveImpact": move="drive"
			add(a.hits,move)
			add(a.damage,move,h.damage)
		if sim.round_over!="":
			data.times.append([frames,F.ROUND_SECONDS*60-sim.round_ticks])
			frames=0
			if sim.round_over=="TIME OVER": data.timeouts+=1
			if sim.round_winner>=0: data[sim.lineup[sim.round_winner]].rounds+=1
			if sim.match_winner>=0:
				data.winner=sim.lineup[sim.match_winner]
				for i in 2:
					data[sim.lineup[i]].best=sim.match_best[i]
					data[sim.lineup[i]].hp_damage=sim.match_damage[i]
				return data
	return data

func _initialize():
	var level=int(OS.get_cmdline_user_args()[0])
	assert(level>=1 and level<=5)
	var sim=F.new(256)
	sim.stage_extension=840
	sim.training_mode=true
	sim.match_rules=true
	var out=FileAccess.open("res://.godot/balance_%d.jsonl"%level,FileAccess.WRITE)
	for pair in 100:
		for side in 2:
			out.store_line(JSON.stringify(play(sim,level,pair,side)))
		if pair%10==0: out.flush()
	out.close()
	print("OK balance ",level)
	quit()
