extends Node3D

const SELECT_SCALE = .8

const NEON=[Color("37e8ff"),Color("ff3268")]
const STEEL=Color("252437")
const BLACK=Color("090b18")
const RUST=Color("673635")
const GOLD=Color("ffc45b")
var camera=Camera3D.new()
var deck=ShaderMaterial.new()
var actors=[]
var beams=[]
var boxes=[]
var rings=[]
var clock=0.
var selection

func mesh_node(shape,mat,pos):
	var item=MeshInstance3D.new()
	item.mesh=shape
	item.material_override=mat
	item.position=pos
	item.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(item)
	return item

func bar(a,b,width,color):
	var axis=(b-a).normalized()
	var normal=Vector3.BACK if absf(axis.z)<.99 else Vector3.UP
	var cross=axis.cross(normal).normalized()
	boxes.append([Transform3D(Basis(cross*width,b-a,cross.cross(axis)*width),(a+b)*.5),color])

func block(p,size,color):
	boxes.append([Transform3D(Basis.from_scale(size),p),color])

func batch(shape,items,lit):
	var mat=StandardMaterial3D.new()
	mat.vertex_color_use_as_albedo=true
	mat.vertex_color_is_srgb=true
	if not lit: mat.shading_mode=BaseMaterial3D.SHADING_MODE_UNSHADED
	var group=MultiMeshInstance3D.new()
	var parts=MultiMesh.new()
	parts.transform_format=MultiMesh.TRANSFORM_3D
	parts.use_colors=true
	parts.mesh=shape
	parts.instance_count=items.size()
	for i in items.size():
		parts.set_instance_transform(i,items[i][0])
		parts.set_instance_color(i,items[i][1])
	group.multimesh=parts
	group.material_override=mat
	group.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(group)

func truss(origin,along,across,count):
	for edge in [Vector3.ZERO,across]:
		bar(origin+edge,origin+edge+count*along,.125,BLACK)
		bar(origin+edge+Vector3(0,.05,.058),origin+edge+count*along+Vector3(0,.05,.058),.025,RUST)
	for j in count:
		var p=origin+j*along
		bar(p,p+across+along,.075,STEEL)
		bar(p+across,p+along,.075,BLACK)
		bar(p,p+across,.054,BLACK)

func chain(start,step,count):
	var rot=Basis(Vector3.BACK,atan2(-step.x,step.y))
	for j in count:
		var basis=rot*Basis(Vector3.UP,.27 if j%2==0 else 1.28)*Basis(Vector3.RIGHT,PI*.5)
		rings.append([Transform3D(basis.scaled_local(Vector3(1.,1.,1.55)),start+step*j),Color("665266")])

func _ready():
	add_child(camera)
	camera.fov=42
	camera.current=true
	var sky=QuadMesh.new()
	sky.size=Vector2(72,36)
	var city=ShaderMaterial.new()
	city.shader=preload("res://last_arena/city.gdshader")
	mesh_node(sky,city,Vector3(0,1,-36))
	var floor_mesh=PlaneMesh.new()
	floor_mesh.size=Vector2(19,10)
	deck.shader=preload("res://last_arena/deck.gdshader")
	mesh_node(floor_mesh,deck,Vector3(0,0,1.8))
	var lamps=[]
	var sun=DirectionalLight3D.new()
	sun.rotation_degrees=Vector3(-38,-26,0)
	sun.light_energy=1.6
	add_child(sun)
	truss(Vector3(-12,5.02,-3),Vector3.RIGHT,Vector3.UP*.69,24)
	for y in [.18,.52,.86]:
		block(Vector3(0,y,-3.12),Vector3(19,.055,.07),STEEL)
	block(Vector3(0,.91,-3.12),Vector3(19,.026,.07),RUST)
	for j in range(-6,7):
		block(Vector3(j*1.48,.46,-3.12),Vector3(.09,.94,.13),BLACK)
		block(Vector3(j*1.48,.87,-3.05),Vector3(.052,.085,.03),GOLD)
	for i in 2:
		var side=2*i-1
		var tint=NEON[i]
		truss(Vector3(side*8.01,-1,-2.7),Vector3.UP*.91,Vector3.RIGHT*side*.56,9)
		truss(Vector3(side*4.76,-1,-6),Vector3.UP*1.04,Vector3.RIGHT*side*.53,8)
		chain(Vector3(side*7.36,5.8,-1.7),Vector3(-side*.087,-.19,0),17)
		chain(Vector3(side*1.1,5.6,-4.8),Vector3(side*.035,-.19,0),7)
		for j in 6:
			var p=Vector3(side*(4.4+j*.48),4.97,-2.7)
			block(p,Vector3(.42,.34,.3),BLACK)
			lamps.append([Transform3D(Basis(Vector3.BACK,PI*.5),p+Vector3.BACK*.17),Color("ffefdc") if j%3 else tint])
		for j in 4:
			block(Vector3(side*(4.24+(j-1.5)*.95),.05,-2.42),Vector3(.81,.08,.14),tint)
		var beam=ShaderMaterial.new()
		beam.shader=preload("res://last_arena/beam.gdshader")
		beam.set_shader_parameter("tint",tint)
		var quad=QuadMesh.new()
		quad.size=Vector2(6.7,5.5)
		beams.append(mesh_node(quad,beam,Vector3(side*5.2,2.18,-1.4)))
		var actor=Sprite3D.new()
		actor.region_enabled=true
		actor.pixel_size=6.7/512.
		actor.flip_h=i==1
		actor.shaded=false
		actor.texture_filter=BaseMaterial3D.TEXTURE_FILTER_LINEAR
		actor.position=Vector3(side*4.24,155.*actor.pixel_size,0)
		actor.render_priority=3
		actor.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		add_child(actor)
		actors.append(actor)
	# Suspended LED marquee, behind the roster.
	block(Vector3(0,3.98,-4.85),Vector3(3.35,.86,.17),BLACK)
	for y in [3.59,4.37]:
		block(Vector3(0,y,-4.74),Vector3(3.3,.04,.04),RUST)
		for s in [-1,1]:
			block(Vector3(s*1.38,y,-4.69),Vector3(.54,.048,.03),GOLD)
	var signboard=Label3D.new()
	signboard.text="V I C E B O U N D"
	signboard.font=selection.font
	signboard.font_size=34
	signboard.pixel_size=.008
	signboard.modulate=GOLD
	signboard.position=Vector3(0,3.98,-4.71)
	add_child(signboard)
	var tube=CapsuleMesh.new()
	tube.radius=.105
	tube.height=.365
	tube.radial_segments=16
	tube.rings=4
	batch(tube,lamps,false)
	batch(BoxMesh.new(),boxes,false)
	var link=TorusMesh.new()
	link.inner_radius=.066
	link.outer_radius=.112
	link.rings=14
	link.ring_segments=6
	batch(link,rings,true)
	_process(0.)

func _process(delta):
	if not visible: return
	clock+=delta
	var vs=selection.step=="vs"
	var actor_scale=1.0 if vs else SELECT_SCALE
	deck.set_shader_parameter("actor_scale",actor_scale)
	var t=selection.elapsed
	var push=.38*smoothstep(0.,1.9,t)-.62*exp(-8.*t) if vs else 0.
	camera.position=Vector3(.09*sin(clock*.46),2.35+.026*sin(clock*.62),10.-push)
	camera.look_at(Vector3(0,1.65,0))
	var energy=Vector2.ZERO
	for i in 2:
		var side=2*i-1
		var pose=selection.current_pose(i)
		var sprite=actors[i]
		sprite.scale=Vector3.ONE*actor_scale
		sprite.position.y=155.*sprite.pixel_size*actor_scale
		sprite.texture=pose[0]
		sprite.region_rect=pose[1]
		sprite.modulate=pose[2]
		var rect=pose[1]
		var size=sprite.texture.get_size()
		var key="a" if i==0 else "b"
		deck.set_shader_parameter("fighter_"+key,sprite.texture)
		deck.set_shader_parameter("rect_"+key,Vector4(rect.position.x/size.x,rect.position.y/size.y,rect.size.x/size.x,rect.size.y/size.y))
		if selection.locked[i] and not vs:
			energy[i]=.32+1.4*exp(-5.*maxf(0.,t-selection.since[i]))
		var angle=side*(-.32+.09*sin(clock*1.6+i))
		beams[i].rotation.z=angle
		beams[i].position.x=side*5.88+2.75*sin(angle)
		beams[i].material_override.set_shader_parameter("strength",1.3+energy[i])
	deck.set_shader_parameter("alternate",selection.picks[0]==selection.picks[1])
	deck.set_shader_parameter("flash",energy)
