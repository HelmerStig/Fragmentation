extends RefCounted

var time=0.
var rng=RandomNumberGenerator.new()
var dog_x=0.
var direction=1
var wait=1.5
var step=0.
var puffs=[]
var puff_index=0
var particles=MultiMesh.new()

func setup(s):
	rng.seed=1865
	for p in s.data.particles:
		if p.type=="houndDust": puffs.append(p)
	particles.transform_format=MultiMesh.TRANSFORM_3D
	particles.use_colors=true
	particles.mesh=QuadMesh.new()
	particles.instance_count=s.data.particles.size()
	var node=MultiMeshInstance3D.new()
	node.multimesh=particles
	node.material_override=s.material(s.SOFT)
	node.material_override.set_shader_parameter("particle",true)
	s.world.add_child(node)

func height(x,z):
	var t=clampf((-z-3.4)/16.,0.,1.)
	return t*t*(1.35+.65*sin(x*.11-.6)+.45*cos(x*.07+z*.06))

func cell(node,i,flip=false):
	var x=(i%4)*.25
	var y=floorf(i*.25)*.25
	node.material_override.set_shader_parameter("crop",Vector4(x+.25,y,x,y+.25) if flip else Vector4(x,y,x+.25,y+.25))

func update(s,dt):
	time+=dt
	var gust=.5+.5*sin(time*.85)*cos(time*.37+.9)
	var wind=.72+gust*1.15
	for i in 2:
		s.objects[s.data.vanes[i]].rotation.z=time*.52+i*PI*.5
	var pivot=s.data.pivot
	var bell=s.objects[s.data.bell]
	var angle=sin(time*1.65)*.075*wind
	bell.rotation.z=angle
	bell.position=Vector3(pivot.x+sin(angle)*pivot.arm,pivot.y-cos(angle)*pivot.arm,pivot.z)
	for b in s.data.birds:
		b.x=wrapf(b.x+b.speed*dt,-21,21)
		var y=b.baseY+sin(time*1.1+b.phase)*.55
		var bird=s.objects[b.mesh]
		bird.transform=Transform3D(Basis(Vector3.BACK,sin(time*1.4+b.phase)*.06)*Basis.from_scale(Vector3(b.dir*b.sc,b.sc,1)),Vector3(b.x,y,b.z))
		cell(bird,1+int(time*b.flapSpeed+b.phase)%13)
		var x=b.x+.68*y*.55
		var z=b.z+.73*y*.55
		s.shadows[b.shadow].position=Vector3(x,height(x,z)+.026,z)
	for leaf in s.data.leaves:
		leaf.x+=leaf.vx*wind*dt
		leaf.y+=(leaf.vy+sin(time*3.8+leaf.phase)*.65*gust)*dt
		leaf.rot+=leaf.spin*wind*dt
		if leaf.y<height(leaf.x,leaf.z)+.08: leaf.y=height(leaf.x,leaf.z)+.12+gust*.4
		if leaf.x>11.5:
			leaf.x=-11.5-rng.randf()*4
			leaf.y=.25+rng.randf()*2.4
		var node=s.objects[leaf.mesh]
		node.position=Vector3(leaf.x,leaf.y,leaf.z)
		node.rotation=Vector3(sin(leaf.rot)*.4,cos(leaf.rot)*.5,leaf.rot)
		node.scale=Vector3.ONE*leaf.sc
	hound(s,dt,wind)
	dust(s,dt,wind,gust)

func hound(s,dt,wind):
	if wait>0:
		wait-=dt
		if wait<=0:
			direction=1 if rng.randf()>.5 else -1
			dog_x=-16.5*direction
	else:
		dog_x+=direction*3.85*dt
		if absf(dog_x)>17.5: wait=7.5+rng.randf()*6.5
	s.dog.visible=wait<=0
	s.dog_shadow.visible=wait<=0
	if wait>0: return
	var y=height(dog_x,-4.58)
	s.dog.position=Vector3(dog_x,y-.1,-4.58)
	s.dog_shadow.position=Vector3(dog_x-.058,y+.025,-4.64)
	var frame=2+int(time*12.5)%14
	cell(s.dog,frame,direction<0)
	cell(s.dog_shadow,frame,direction<0)
	step+=dt
	if step>.14:
		step=0.
		var p=puffs[puff_index%puffs.size()]
		puff_index+=1
		p.age=0.
		p.x=dog_x-direction*.45
		p.y=y+.14
		p.vx=-direction*.45+.8*wind
		p.vy=.35+rng.randf()*.25

func dust(s,dt,wind,gust):
	for i in s.data.particles.size():
		var p=s.data.particles[i]
		var kind=p.type
		if kind=="insect":
			var angle=time*p.spd+p.phase
			p.x=p.cx+cos(angle)*p.rad+sin(angle*1.7)*.08
			p.y=p.cy+sin(angle*1.3+p.phase)*p.rad*.65
			p.z=p.cz+sin(angle*.9)*p.rad*.5
			p.a=.55+.4*sin(time*16+p.phase)
		else:
			p.age+=dt
			var ground=kind=="groundDust" or kind=="windGrit"
			if kind=="houndDust" and p.age>=p.life:
				particles.set_instance_color(i,Color.TRANSPARENT)
				continue
			if p.age>=p.life or p.x>11.5:
				p.age=0.
				p.x=-11.5+rng.randf()*5
				p.z=-9.5+rng.randf()*11.8 if ground else rng.randf_range(-6.,3.8)
				p.y=height(p.x,p.z)+.12+rng.randf()*.4 if ground else .2+rng.randf()*3.8
			var t=p.age/p.life
			p.x+=p.vx*dt*(wind if ground else 1.)
			p.y+=(p.vy+sin(time*1.6+p.phase)*(.35 if kind=="cottonFluff" else .1))*dt
			p.z+=p.vz*dt
			p.a=sin(t*PI)*(.82 if kind=="cottonFluff" else .65)
			if p.kind==2:
				p.size=p.baseSize*(.65+t*1.35)
				p.a=sin(t*PI)*(.18+.18*gust)
		var size=p.size*(1.25 if p.kind==2 else 1.65)
		particles.set_instance_transform(i,Transform3D(Basis.from_scale(Vector3(size,size,1)),Vector3(p.x,p.y,p.z)))
		particles.set_instance_color(i,Color(p.r,p.g,p.b,p.a))
