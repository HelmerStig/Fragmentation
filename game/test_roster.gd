extends "res://test_move_matrix.gd"

func _initialize():
	report=FileAccess.open("res://.godot/roster_matrix.csv",FileAccess.WRITE)
	sim.stage_extension=840
	sim.training_mode=true
	sim.match_rules=true
	assert(not sim.valid_lineup(["Nazy"]))
	assert(not sim.valid_lineup(["Nazy","Unknown"]))
	for rival in ["KKK","Slave"]:
		mirror.clear()
		for side in 2:
			sim.lineup=["Nazy",rival] if side==0 else [rival,"Nazy"]
			sim.reset_match()
			var f=sim.fighters[side]
			assert(f.id=="Nazy" and sim.clips["Nazy/Parry"]==sim.clips["Nazy/Block"])
			assert(not sim.begin_special(f,F.LIGHT_KICK))
			f.meter=300.
			for level in [1,2,3]:
				f.super_level=level
				assert(not sim.try_super(side,0) and f.meter==300.)
			for attacker in 2:
				for corner in [false,true]:
					for move in F.NORMALS:
						for mode in ["hit","guard","miss"]:
							check_case(attacker,corner,move,mode,0)
	report.close()
	print("Audit roster ",cases," failures ",failures)
	quit(int(failures>0))
