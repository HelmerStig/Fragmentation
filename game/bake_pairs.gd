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
		for move in (["FrontThrow","BackThrow","DriveImpact"] if actor==0 else ["SkullCrusher","IronSwing","DriveImpact"]):
			sim.reset()
			var f=sim.fighters[actor]
			var v=sim.fighters[1-actor]
			var di=move=="DriveImpact"
			var back=move in ["IronSwing","BackThrow"]
			f.face=1
			v.face=-1
			f.x=640 if back else (374 if di else 460)
			v.x=f.x+(370 if di else 172)
			var key=f.id+"/"+move
			var rows=[]
			var hit=-1
			for tick in (134 if di else 70):
				var atk=Fight.DRIVE if di else Fight.PUNCH|Fight.LIGHT_KICK
				if back: atk|=Fight.LEFT
				if tick>0: atk=0
				var guard=Fight.DOWN|Fight.RIGHT if di else 0
				sim.step(atk if actor==0 else guard,guard if actor==0 else atk)
				var row=[]
				if sim.impacts.size():hit=tick
				for fighter in [f,v]:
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
			print(key," ",hit," ",v.action)
			data[key]={"rows":rows,"hit":hit}
	FileAccess.open(ProjectSettings.globalize_path("res://../demo-moves/paired-data.js"),FileAccess.WRITE).store_string("const pairedData="+JSON.stringify(data)+";\n")
	arm.free()
	sprite.free()
	quit()
