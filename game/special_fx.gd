extends Node2D
var sim
var atlases = {}
var chain = Sprite2D.new()
var embers = []
var last_tick = -1
var dust_sprite = GradientTexture2D.new()
const PALMS = [[1,444,375],[7,394,402],[9,329,399],[11,265,350],[23,278,356],
	[24,281,383],[25,351,413],[27,558,404],[29,709,256]]

func _ready():
	dust_sprite.width = 96
	dust_sprite.height = 96
	dust_sprite.fill = GradientTexture2D.FILL_RADIAL
	dust_sprite.fill_from = Vector2(.5,.5)
	dust_sprite.fill_to = Vector2(1.,.5)
	dust_sprite.gradient = Gradient.new()
	dust_sprite.gradient.colors = PackedColorArray([Color.WHITE,Color(1,1,1,0)])
	for moves in sim.SPECIALS.values():
		for move in moves:
			atlases[move] = load("res://generated/fx-"+move+".png")
	chain.region_enabled = true
	chain.visible = false
	chain.material = ShaderMaterial.new()
	chain.material.shader = preload("res://cotton/fighter.gdshader")
	chain.material.set_shader_parameter("chain",true)
	add_child(chain)

func update_chain(f,material):
	chain.visible = f.action in ["ChainHook","ChainUppercut"]
	if not chain.visible: return
	chain.texture = atlases[f.action]
	chain.region_rect = region_at(f.age)
	chain.position = Vector2(f.x-640+384*f.face*sim.FX_UNIT,-330*sim.FX_UNIT)
	chain.scale = Vector2(f.face,1)*3.*sim.FX_UNIT
	for key in ["night","side","key","facing","flame"]:
		chain.material.set_shader_parameter(key,material.get_shader_parameter(key))

func fire_source():
	var caster = sim.fighters[0]
	if caster.action=="Inferno" and caster.age>=48:
		var intensity = smoothstep(48.,68.,caster.age)*(1.-smoothstep(98.,117.,caster.age))
		return Vector4(inferno_x(caster)-640.,-245.,intensity,.44)
	if not sim.shots.is_empty():
		var s = sim.shots[0]
		var x = s.x+s.dir*sim.FX_UNIT*(325.+606.*s.age*s.speed/35.28)
		return Vector4(x-640,-362*sim.FX_UNIT,1.-smoothstep(0.,18.,s.burst),0.)
	for f in sim.fighters:
		if f.action=="GroundBreaker":
			var age = f.age-sim.clip(f).impact_tick
			if age>=0. and age<18.:
				var x = f.x+f.face*(272.+age*8.)*sim.FX_UNIT
				return Vector4(x-640,-92.,[.48,.71,.95][f.power]*(1.-smoothstep(8.,18.,age)),.55)
		if f.action=="Hellfire":
			var age = f.age-42.
			var rise = smoothstep(0.,7.,age)
			var power = (.36*smoothstep(-22.,0.,age)+.74*rise)*(1.-smoothstep(38.,57.,age))
			return Vector4(f.x-640+351*f.face*sim.FX_UNIT,-20.-135.*rise,power,rise)
		if f.action=="Purification" and f.age<56:
			var frame = sim.boxes.pose(sim.clip(f),f.age).frame
			var hand = PALMS[0]
			for pose in PALMS:
				if pose[0]>frame: break
				hand = pose
			return Vector4(f.x-640+(hand[1]-384)*f.face*sim.FX_UNIT,(hand[2]-618)*sim.FX_UNIT,.72*smoothstep(13.,56.,f.age),0.)
	return Vector4.ZERO

func update_fire():
	var source = fire_source()
	if sim.tick<last_tick or sim.tick==0: embers.clear()
	if sim.tick!=last_tick:
		last_tick = sim.tick
		while embers.size()>0 and sim.tick-embers[0].born>=32: embers.pop_front()
		if source.z>.45 and (source.w>0. or not sim.shots.is_empty()):
			for j in (3 if source.w>0. else 1):
				var seed = sim.tick*3+j
				var drift = sin(seed*37.17)
				var pos = Vector2(source.x+drift*(18.+source.w*90.),source.y+cos(seed*12.3)*(15.+source.w*125.))
				var vx = drift*1.6 if source.w>0. else -sim.shots[0].dir*(2.+drift)
				embers.append({"born":sim.tick,"pos":pos,"vel":Vector2(vx,-3.+sin(seed*2.7)*1.8)})
	source.z *= .96+.04*sin(sim.tick*1.3)
	return source

func region_at(age):
	var index = floori(age*.5)
	return Rect2(index%8*512,index/8*320,512,320)

# The demo draws in a 768px character cell, with 192px of headroom in the FX atlas.
func paint(move,age,x,face):
	var region = region_at(age)
	draw_set_transform(Vector2(x-640,0),0,Vector2(face,1)*sim.FX_UNIT)
	draw_texture_rect_region(atlases[move],Rect2(-384,-810,1536,960),region)

func inferno_x(f):
	return f.x+f.face*lerpf(105.,278.,smoothstep(55.,70.,f.age))

func inferno(f):
	if f.age>=8 and f.age<64:
		var a = f.age-8
		paint("SpectralMarch",a,f.x-f.direction*568*smoothstep(.34,.66,a/56.),f.direction)
	if f.age<49 or f.age>=118: return
	var sample = 56+2*(int(f.age/2)%4)
	var anchor = 709.+(sample-56)*606./35.28
	if f.age>=98:
		sample = 92+f.age-98
		anchor = 1315.
	var scale_fx = (.25+1.23*smoothstep(49.,70.,f.age)+.1*sin(f.age*.9))*sim.FX_UNIT
	draw_set_transform(Vector2(inferno_x(f)-640,-245),0,Vector2(f.face,1)*scale_fx)
	draw_texture_rect_region(atlases.Purification,Rect2(-anchor,-448,1536,960),region_at(sample))

func _draw():
	for f in sim.fighters:
		if f.action=="Inferno": inferno(f)
		if not atlases.has(f.action): continue
		if f.action in ["ChainHook","ChainUppercut"]: continue
		if f.action=="Purification" and f.age>=sim.clip(f).impact_tick: continue
		var x = f.x
		if f.action=="IronCyclone":
			# The baked vortex is centered at 200 + 585, the fighter at 384.
			x -= f.face*(200+585-384)*sim.FX_UNIT
		if f.action in ["SpectralMarch","PhantomKick"]:
			var p = f.age/(sim.clip(f).impact_tick/.7 if f.action=="PhantomKick" else float(sim.clip(f).duration_ticks))
			x -= f.face*768*sim.FX_UNIT*smoothstep(.34,.66,p)
		paint(f.action,f.age,x,f.face)
		if f.action=="GroundBreaker":
			var clip = sim.clip(f)
			ground_burst(f,f.age-clip.impact_tick,(clip.duration_ticks-clip.impact_tick)*.32)
	for shot in sim.shots:
		var elapsed = shot.age*shot.speed
		var sample = minf(34,elapsed) if shot.burst<0 else 36+shot.burst
		var shift = (elapsed-minf(35.28,floorf(sample/2.)*2.))*606/35.28
		paint("Purification",minf(111,56+sample),shot.x+shot.dir*shift*sim.FX_UNIT,shot.dir)
	draw_set_transform(Vector2.ZERO)
	for e in embers:
		var age = sim.tick-e.born
		var pos = e.pos+e.vel*age+Vector2(0,.026*age*age)
		var fade = 1.-smoothstep(3.,32.,age)
		draw_circle(pos,3.8,Color(1.,.18,.015,.21*fade))
		draw_line(pos,pos+e.vel*.8,Color(1.,.44+.4*fade,.12,.95*fade),1.6,true)


func ground_burst(f,age,travel):
	if age<0 or age>=36: return
	# Chain contact and wave travel use the same coordinates as the hit test.
	var origin = Vector2(f.x-640+f.face*272*sim.FX_UNIT,-4)
	var size_factor = [1.,1.32,1.75][f.power]
	# Fan out from the chain tip, then let the leading jet follow the shockwave.
	for j in 3:
		var t = age-[0.,2.,5.][j]
		if t<0. or t>=16.: continue
		var anchor = origin+Vector2(f.face*(0. if j==0 else 405.*sim.FX_UNIT*minf(1.,age/travel)*[0.,.48,1.][j]),0)
		var angle = [-.15,.42,.84][j]*f.face
		draw_set_transform(anchor,angle,Vector2(f.face*.34,[.31,.24,.17][j])*size_factor)
		var region = region_at(44.+t*3.)
		draw_texture_rect_region(atlases.Hellfire,Rect2(-735,-807,1536,960),region,Color(1.,1.,.86,1.-smoothstep(10.,16.,t)))
	draw_set_transform(origin,0,Vector2(f.face,1)*size_factor)
	var flash = 1.-smoothstep(0.,8.,age)
	if flash>0.:
		draw_texture_rect(dust_sprite,Rect2(-168,-98,336,149),false,Color(1.,.55,.18,.84*flash))
		draw_texture_rect(dust_sprite,Rect2(-116,-30,232,55),false,Color(1.,.93,.62,flash))
	var count = [44,66,88][f.power]
	var initial = [24,36,48][f.power]
	for i in count:
		var seed = float(i)*37.19
		var start = 0. if i<initial else (i-initial)*travel/(count-initial)
		var t = age-start
		if t<0. or t>=20.: continue
		var base = 405.*sim.FX_UNIT*start/travel/size_factor
		var vx = sin(seed)*7.+2.
		var speed = 9.+6.*cos(seed*2.7)
		var pos = Vector2(base+t*vx,-t*(speed-.42*t))
		if pos.y>2.: continue
		var fade = 1.-smoothstep(8.,20.,t)
		if i%3==0:
			var size = Vector2(56.+t*5.,38.+t*4.)
			draw_texture_rect(dust_sprite,Rect2(pos*.6+Vector2(base*.4,0)-size*.5,size),false,Color(.82,.56,.31,.36*fade))
		elif i%3==1:
			var tail = Vector2(vx,-speed+.84*t)
			draw_line(pos,pos+tail*1.25,Color(1.,.71,.32,fade),2.,true)
		else:
			var chip = Vector2(3.+2.*sin(seed),0).rotated(seed+t*.28)
			draw_line(pos-chip,pos+chip,Color(.24,.12,.055,fade),4.,true)
			draw_line(pos-chip-Vector2.UP,pos+chip*.35,Color(.79,.48,.21,fade),1.4,true)
