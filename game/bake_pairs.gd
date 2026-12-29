extends SceneTree
# Bake the two-fighter previews from gameplay, including side switches and arm masks.
const Fight=preload("res://fight.gd")
func _init():
	var sim=Fight.new()
	sim.training_mode=true
	var data={}
	var arm=preload("res://throw_arm.gd").new()
	var sprite=Sprite2D.new()
	sprite.region_rect=Rect2(0,0,512,512)
	for actor in 2:
		var throws = ["FrontThrow","BackThrow"] if actor==0 else ["SkullCrusher","IronSwing"]
		for move in throws+["DriveImpact","Surge","Deflect","PerfectDeflect","Overload","WallCrush"]:
			sim.reset()
			var f=sim.fighters[actor]
			var v=sim.fighters[1-actor]
			var wall=move=="WallCrush"
			var di=move=="DriveImpact" or wall
			var overload=move=="Overload"
			if overload:
				f.drive=60
				f.drive_delay=120
				f.x=640
				v.x=1100
			var surge=move=="Surge"
			var parry=move.ends_with("Deflect")
			var perfect=move=="PerfectDeflect"
			var back=move in ["IronSwing","BackThrow"]
			f.face=1
			v.face=-1
			if not overload:
				f.x=640 if back else (374 if di else 460)
				v.x=f.x+(370 if di else 172)
			if surge:
				f.x=196
				v.x=988
			if parry:
				f.x=556
				v.x=716
			if wall:
				v.x=1092
				f.x=v.x-338
			var key=f.id+"/"+move
			var rows=[]
			var surge_fx=[]
			var hit=-1
			var counter=-1
			var recovery=-1
			var crash=-1
			var landing=-1
			for tick in (210 if wall else (Fight.Drive.MAXIMUM+85 if overload else (134 if di else (96 if perfect else 70)))):
				var atk=Fight.DRIVE if di else Fight.PUNCH|Fight.LIGHT_KICK
				if back: atk|=Fight.LEFT
				if tick>0: atk=0
				var guard=Fight.DOWN|Fight.RIGHT if di else 0
				if overload: atk=Fight.PARRY if tick>=10 and tick<36 else 0
				if surge:
					atk = Fight.DEFLECT if tick>=4 and tick<=8 else 0
					if tick in [5,8]: atk |= Fight.RIGHT
					if tick==28: atk=Fight.PUNCH
				if parry:
					guard=Fight.DRIVE if tick==0 else 0
					atk=Fight.PARRY if tick>=(25 if perfect else 7) and tick<38 else 0
					if perfect and tick==39: atk=Fight.PUNCH
				sim.step(atk if actor==0 else guard,guard if actor==0 else atk)
				if wall:
					if "wall-crush" in sim.events: crash=tick
					if landing<0 and v.landed: landing=tick
				if overload:
					if "overload-"+f.id in sim.events: hit=tick
					if "restored-"+f.id in sim.events: recovery=tick
				if surge: surge_fx.append([snappedf(Fight.Drive.surge_energy(sim,f),.001),sim.tick])
				var row=[]
				if sim.impacts.size():
					if parry and hit>=0: counter=tick
					else: hit=tick
					if parry and counter<0: assert(sim.impacts[0].get("parried",false) and sim.impacts[0].perfect==perfect)
				for fighter in ([f] if overload else [f,v]):
					var i=actor if fighter==f else 1-actor
					var clip=sim.clip(fighter)
					var frame=sim.boxes.pose(clip,fighter.age)
					if sim.throws.owner>=0 or fighter.throw_tick>=0: frame=sim.throws.pose(sim,i)
					var path=frame.get("texture",clip.texture).get_file().get_basename()
					var dir=1 if path in ["IronSwing","BackThrow"] else fighter.face
					var r=frame.region
					var entry=[path,int(r[0]/768),int(r[1]/768),fighter.x,fighter.y,dir]
					if i==actor and sim.throws.owner>=0:
						arm.hide()
						arm.apply(sprite,sim.throws,int(frame.frame)-1)
						if arm.visible:
							var poly=[]
							for p in arm.polygon:poly.append([roundi(p.x*1.5),roundi(p.y*1.5)])
							entry.append(poly)
						elif sim.throws.swing() and sim.throws.time<=24:entry.append([])
					row.append(entry)
				rows.append(row)
			print(key," ",hit," ",counter," ",v.action)
			assert(hit>=0 and (not perfect or counter>=0))
			data[key]={"rows":rows,"hit":hit}
			if wall:
				assert(crash>hit and landing>crash and v.action=="Dizzy")
				data[key].crash=crash
				data[key].landing=landing
			if overload:
				assert(recovery-hit==Fight.Drive.MAXIMUM)
				data[key].recovery=recovery
			if surge: data[key].surge=surge_fx
			if counter>=0: data[key].counter=counter
	FileAccess.open(ProjectSettings.globalize_path("res://../demo-moves/paired-data.js"),FileAccess.WRITE).store_string("const pairedData="+JSON.stringify(data)+";\n")
	arm.free()
	sprite.free()
	quit()
