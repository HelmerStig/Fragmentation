extends "res://cotton/life.gd"

var fire_material
var flames=MultiMesh.new()

func setup(s):
	# Distribute foreground sparks along the full camera track.
	var sparks=s.data.particles.filter(func(p): return p.type=="fgEmber")
	for i in 2:
		for spark in sparks: s.data.particles.append(spark.duplicate())
	super.setup(s)
	flames.transform_format=MultiMesh.TRANSFORM_3D
	flames.use_custom_data=true
	flames.mesh=QuadMesh.new()
	flames.mesh.center_offset=Vector3(0,.5,0)
	flames.instance_count=s.data.fires.size()
	for i in flames.instance_count:
		var f=s.data.fires[i]
		flames.set_instance_transform(i,Transform3D(Basis.from_scale(Vector3(f.w,f.h,1)),Vector3(f.x,f.y,f.z)))
		flames.set_instance_custom_data(i,Color(f.fps,f.phase,float(f.flip),f.alpha))
	var node=MultiMeshInstance3D.new()
	node.multimesh=flames
	fire_material=s.material(preload("res://cotton/fire.gdshader"))
	fire_material.set_shader_parameter("focused",s.focus_pass.visible)
	node.material_override=fire_material
	node.material_override.set_shader_parameter("atlas",load(s.base_dir+"fire_spritesheet.png"))
	s.world.add_child(node)
	for p in s.data.particles:
		p.start=Vector3(p.x,p.y,p.z)
		if p.type=="fgEmber":
			p.age=rng.randf()*p.life
			p.start=Vector3(rng.randf_range(-12.,10.),rng.randf_range(-.25,.65),p.z)
			p.phase=rng.randf()*TAU

func update(s,dt):
	time+=dt
	var swing=sin(time*1.85)*.14+sin(time*.72)*.05
	var pivot=s.data.pivot
	var lamp=s.objects[s.data.lantern]
	lamp.rotation.z=swing
	lamp.position=Vector3(pivot.x+.26*sin(swing),pivot.y-.26*cos(swing),pivot.z)
	for c in s.data.crows:
		var bird=s.objects[c.mesh]
		bird.rotation.z=sin(time*2.2+c.phase)*.05
		var feet=Vector2(.035*c.dir,.091)*c.scale
		var offset=feet-feet.rotated(bird.rotation.z)
		bird.position.x=c.x+offset.x
		bird.position.y=c.y+offset.y+maxf(0.,sin(time*1.4+c.phase)-.92)*.65
	for i in particles.instance_count:
		var p=s.data.particles[i]
		if p.type=="fgEmber" and p.age+dt>=p.life:
			p.start.x=rng.randf_range(-12.,10.)
		p.age=fmod(p.age+dt,p.life)
		var t=p.age/p.life
		var pos=p.start+Vector3(p.vx,p.vy,p.vz)*p.age
		var size=p.size
		var color=Color(p.r,p.g,p.b,p.a)
		if p.type=="mist":
			p.x=wrapf(p.x+p.vx*dt,-16.,16.)
			pos=Vector3(p.x,p.y,p.z)
			size=3.2+sin(time*.4+p.phase)*.5
		elif p.type=="ember":
			pos.x+=sin(time*5.8+p.phase+6.*t)*p.swirl*.16
			size=p.baseSize*1.6*(1.-t*.48)
			color=Color(1.,.95-.77*t,maxf(.02,.52-.62*t),sin(t*PI)*(.72+.28*sin(time*18.+p.phase*3.)))
		elif p.type=="fgEmber":
			pos.x+=sin(time*1.9+p.phase)*.18
			size*=1.38
			color.a=sin(t*PI)*(.87+.13*sin(time*13.+p.phase))
		else:
			pos.x+=sin(time*2.6+p.phase)*.05
			size=p.baseSize*(.7+t*1.7)
			var warm=maxf(0.,1.-t*2.2)
			color=Color(.1+warm*.26,.09+warm*.1,.11,sin(t*PI)*.32)
		particles.set_instance_transform(i,Transform3D(Basis.from_scale(Vector3(size,size,1)),pos))
		particles.set_instance_color(i,color)
