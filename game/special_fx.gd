extends Node2D
var sim
var atlases = {}
var chain = Sprite2D.new()
const ChainLinks = preload("res://chain_links.gd")
const GRIP = [690,654,596,596,596,596,596,596,596,608,608,625,625,612,612]

func close_hook(f,frame):
	return f.action in ["ChainHook","ChainUppercut"] and frame>=10 and frame<=32 and absf(sim.fighters[1-sim.fighters.find(f)].x-f.x)<390.

func short_cast(f):
	return absf(sim.fighters[1-sim.fighters.find(f)].x-f.x)<=384.*sim.FX_UNIT and sim.fighters[1-sim.fighters.find(f)].y==0 and (f.grab or f.age<=sim.clip(f).impact_tick)

func hook_cut(f,frame):
	var cut = 768
	if f.grab and f.action in ["ChainHook","ChainUppercut"] and frame>=16 and frame<=30:
		cut = GRIP[int(frame)-16]
	# Stop the painted links inside the target silhouette at point-blank range.
	if close_hook(f,frame) and short_cast(f):
		cut = mini(cut,384+roundi(absf(sim.fighters[1-sim.fighters.find(f)].x-f.x)/sim.FX_UNIT))
	return cut
const EXITS = [264,267,267,268,267,268,275,269,270,267,271,270,268,269,285,285,316,316,368,368,386,386]
var hook_layers = [Node2D.new(),Node2D.new()]
var iron = []
var orb_rect = ColorRect.new()
var shock_rects = []
var shockwaves = []
var barrage_slashes = []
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
			if move in sim.SPECIALS.Nazy: continue
			atlases[move] = load("res://generated/fx-"+move+".png")
	chain.region_enabled = true
	chain.z_index = -3 # The extended cable passes behind the opponent even before contact.
	chain.visible = false
	chain.material = ShaderMaterial.new()
	chain.material.shader = preload("res://cotton/fighter.gdshader")
	chain.material.set_shader_parameter("chain",true)
	add_child(chain)
	for i in 2:
		iron.append(ChainLinks.make_link(i))
		var layer = hook_layers[i]
		layer.z_index = -3 if i==0 else 0
		add_child(layer)
		layer.draw.connect(draw_hook.bind(layer,i==0))
	orb_rect.mouse_filter = Control.MOUSE_FILTER_IGNORE
	orb_rect.color = Color.WHITE
	orb_rect.visible = false
	orb_rect.material = ShaderMaterial.new()
	orb_rect.material.shader = preload("res://cotton/inferno_orb.gdshader")
	add_child(orb_rect)
	for i in 3:
		var sr = ColorRect.new()
		sr.mouse_filter = Control.MOUSE_FILTER_IGNORE
		sr.color = Color.WHITE
		sr.visible = false
		sr.material = ShaderMaterial.new()
		sr.material.shader = preload("res://cotton/super_shockwave.gdshader")
		add_child(sr)
		shock_rects.append(sr)

func record_super_impacts(contacts):
	for h in contacts:
		if not h.has("super_index") or h.blocked: continue
		var attacker = sim.fighters[1-h.target]
		if attacker.action in sim.LEVEL_TWO:
			var hot = attacker.action=="JudgmentDay"
			shockwaves.append({"pos":h.point-Vector2(640,0),"age":0,"max_age":28 if h.knock else 14,
				"size":680. if h.knock else 255.+h.super_index*35.,
				"c1":Color("fff2a1"),"c2":Color("ff4210") if hot else Color("67ddff")})
		if attacker.action=="Inferno":
			var final_hit = h.knock
			shockwaves.append({"pos":h.point-Vector2(640,0),"age":0,"max_age":20 if final_hit else 11,"size":360. if final_hit else 170.,"c1":Color("ffbe42"),"c2":Color("ff3212")})
		elif attacker.action=="IronBarrage":
			var final_hit = h.knock
			var ang = [-.38,.32,-.26,-1.15][h.super_index]*attacker.face
			barrage_slashes.append({"pos":h.point-Vector2(640,0),"dir":attacker.face,"angle":ang,"age":0,"max_age":18 if final_hit else 12,"finisher":final_hit})
			shockwaves.append({"pos":h.point-Vector2(640,0),"age":0,"max_age":22 if final_hit else 12,"size":410. if final_hit else 195.,"c1":Color("ffd068"),"c2":Color("88e2ff")})

func update_chain(f,material):
	chain.visible = f.action in ["ChainHook","ChainUppercut"]
	if sim.throws.swing():
		chain.material.set_shader_parameter("night",material.get_shader_parameter("night"))
	for layer in hook_layers:
		layer.visible = (chain.visible and f.grab and f.age<44) or (sim.throws.swing() and sim.throws.time<25)
		if layer.visible: layer.queue_redraw()
	chain.modulate.a = 0. if hook_layers[0].visible else 1.
	if not chain.visible: return
	if short_cast(f):
		chain.modulate.a = 0.
	chain.texture = atlases[f.action]
	chain.region_rect = region_at(f.age)
	chain.position = Vector2(f.x-640+384*f.face*sim.FX_UNIT,-330*sim.FX_UNIT)
	chain.scale = Vector2(f.face,1)*3.*sim.FX_UNIT
	for key in ["night","side","key","facing","flame"]:
		chain.material.set_shader_parameter(key,material.get_shader_parameter(key))

func chain_actor():
	if sim.throws.swing(): return sim.throws.owner
	if sim.fighters[0].action in ["ChainHook","ChainUppercut"]: return 0
	return 1

func draw_hook(layer,rear):
	var index = chain_actor()
	var f = sim.fighters[index]
	var v = sim.fighters[1-index]
	if sim.throws.swing():
		var t = sim.throws.time
		var close = smoothstep(0.,5.,t)*(1.-smoothstep(21.,25.,t))
		var pivot = Vector2(v.x-640,-v.y-184.)
		var width = Vector2(sim.throws.direction*63,-6).rotated(sim.throws.direction*1.25*smoothstep(12.,19.,t))
		var hand = Vector2(f.x-640+sim.throws.direction*151*(1.-2.*smoothstep(13.,20.,t)),-247)
		var steel = Color(.85,.78,.82) if chain.material.get_shader_parameter("night") else Color(.98,.91,.85)
		if rear:
			ChainLinks.strand(layer,iron,hand,pivot-width,12.,steel,.6,true,false,.74)
		else:
			ChainLinks.strand(layer,iron,pivot+width,pivot+width*(1.-2.*close),12.*close,steel,.6,false,true,.74)
		return
	if f.action not in ["ChainHook","ChainUppercut"] or not f.grab: return
	var m = sim.clip(f)
	var idx = int(sim.boxes.pose(m,f.age).frame)-11
	if idx<0 or idx>=EXITS.size(): return
	var u = sim.FX_UNIT
	var dx = f.face*u
	var age = f.age-m.impact_tick
	var release = smoothstep(36.,44.,f.age)
	var tighten = smoothstep(0.,6.,age)
	var cut = hook_cut(f,idx+11)
	var start = Vector2(f.x-640+(cut-390)*dx,(minf(EXITS[idx],275.)-618)*u)
	var waist = Vector2(v.x-640,-v.y-238*u)
	var near = waist+Vector2(-74*dx,4)
	var turn = waist+Vector2(103*dx,-6)
	var tone = Color(.83,.78,.85) if chain.material.get_shader_parameter("night") else Color(1.,.94,.88)
	if rear:
		# Use the opponent's sprite alpha to hide the cable behind the hood.
		if cut<768:
			ChainLinks.strand(layer,iron,start,near.lerp(start,release),13.*(1.-tighten)+30.*release,tone,1.-tighten,false,false,u)
		ChainLinks.strand(layer,iron,near,near.lerp(turn,smoothstep(0.,2.,age)), -12.,tone,1.-tighten,true,false,u)
	else:
		var progress = smoothstep(1.,6.,age)*(1.-release)
		var end = turn.lerp(near,progress)
		ChainLinks.strand(layer,iron,turn,end,progress*(11.+16.*(1.-tighten)),tone,1.-tighten,false,true,u)

func shot_x(s):
	return s.x+s.dir*sim.FX_UNIT*(325.+606.*s.age*s.speed/35.28)

func fire_actor():
	if sim.throws.owner==1 or sim.fighters[1].action in ["Hellfire","Inferno","JudgmentDay"]:
		return sim.fighters[1]
	return sim.fighters[0]

func special_heat(mat,follow):
	var orb = Vector4.ZERO
	var column = Vector4.ZERO
	var caster = fire_actor()
	if not sim.shots.is_empty():
		var s = sim.shots[0]
		orb = Vector4(shot_x(s)-640.-follow,-362.*sim.FX_UNIT,s.dir,s.burst)
	if caster.action=="Hellfire":
		column = Vector4(caster.x-640.-follow+351.*caster.face*sim.FX_UNIT,
			caster.age-42.,[.78,.93,1.08][caster.power],caster.face)
	mat.set_shader_parameter("orb_heat",orb)
	mat.set_shader_parameter("column_heat",column)

func fire_source():
	var caster = fire_actor()
	if sim.throws.collar() and not sim.throws.nazy and sim.throws.time>=sim.throws.RELEASE:
		var t = sim.throws.time-sim.throws.RELEASE
		return Vector4(caster.x-640+caster.face*125,-365,.86*(1.-smoothstep(0.,5.,t)),.18)
	if caster.action=="JudgmentDay":
		var j = clampi(floori((caster.age-52.)/20.),0,3)
		var t = caster.age-52.-20.*j
		var power = smoothstep(-16.,2.,t)*(1.-smoothstep(8.,42.,t))
		return Vector4(sim.pillar_x(caster,j)-640,-185.,power*(1.+j*.22),1.)
	if caster.action=="Inferno" and caster.age>=48:
		var intensity = smoothstep(48.,68.,caster.age)*(1.-smoothstep(98.,117.,caster.age))
		return Vector4(inferno_x(caster)-640.,-245.,intensity*(.7+.72*smoothstep(68.,100.,caster.age)),.44)
	var slave = sim.fighters[0] if sim.fighters[0].action in ["Tempest","IronBarrage"] else sim.fighters[1]
	if slave.action=="Tempest" and slave.age>=110:
		return Vector4(slave.x-640.+slave.face*320.,-62.,1.4*(1.-smoothstep(112.,139.,slave.age)),.7)
	if slave.action=="IronBarrage" and slave.age>=30 and slave.age<48:
		var burst = smoothstep(30.,34.,slave.age)*(1.-smoothstep(38.,48.,slave.age))
		return Vector4(slave.x-640.+slave.face*140.,-220.,burst*.75,.35)
	if not sim.shots.is_empty():
		var s = sim.shots[0]
		var x = shot_x(s)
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
	if sim.tick<last_tick or sim.tick==0:
		embers.clear()
		shockwaves.clear()
		barrage_slashes.clear()
	if sim.tick!=last_tick:
		last_tick = sim.tick
		for sw in shockwaves: sw.age += 1
		shockwaves = shockwaves.filter(func(sw): return sw.age<sw.max_age)
		for sl in barrage_slashes: sl.age += 1
		barrage_slashes = barrage_slashes.filter(func(sl): return sl.age<sl.max_age)
		while embers.size()>0 and sim.tick-embers[0].born>=32: embers.pop_front()
		if source.z>.45 and (source.w>0. or not sim.shots.is_empty()):
			for j in (3 if source.w>0. else 1):
				var seed = sim.tick*3+j
				var drift = sin(seed*37.17)
				var pos = Vector2(source.x+drift*(18.+source.w*90.),source.y+cos(seed*12.3)*(15.+source.w*125.))
				var vx = drift*1.6 if source.w>0. else -sim.shots[0].dir*(2.+drift)
				embers.append({"born":sim.tick,"pos":pos,"vel":Vector2(vx,-3.+sin(seed*2.7)*1.8)})
	update_super_shaders()
	source.z *= .96+.04*sin(sim.tick*1.3)
	return source

func update_super_shaders():
	var caster = fire_actor()
	if caster.action=="Inferno" and caster.age>=48 and caster.age<118:
		var charge = smoothstep(48.,68.,caster.age)
		var burst = smoothstep(97.,116.,caster.age)
		var pulse = .5+.5*sin(caster.age*.85)
		var radius = (96.+18.*pulse+74.*smoothstep(68.,98.,caster.age)+190.*burst)*charge
		orb_rect.visible = true
		orb_rect.size = Vector2.ONE*radius*2.
		orb_rect.position = Vector2(inferno_x(caster)-640.-radius,-245.-radius)
		orb_rect.material.set_shader_parameter("age",caster.age/60.)
		orb_rect.material.set_shader_parameter("strength",charge*(1.-burst*.88))
		orb_rect.material.set_shader_parameter("pulse",pulse)
		orb_rect.material.set_shader_parameter("burst",burst)
	else:
		orb_rect.visible = false
	for i in shock_rects.size():
		var sr = shock_rects[i]
		if i<shockwaves.size():
			var sw = shockwaves[i]
			var prog = clampf(float(sw.age)/float(sw.max_age),0.,1.)
			sr.visible = true
			sr.size = Vector2.ONE*sw.size
			sr.position = sw.pos-Vector2.ONE*(sw.size*.5)
			sr.material.set_shader_parameter("progress",prog)
			sr.material.set_shader_parameter("primary_col",sw.c1)
			sr.material.set_shader_parameter("accent_col",sw.c2)
		else:
			sr.visible = false

func region_at(age):
	var index = floori(age*.5)
	return Rect2(index%8*512,index/8*320,512,320)

# The demo draws in a 768px character cell, with 192px of headroom in the FX atlas.
func paint(move,age,x,face):
	var region = region_at(age)
	draw_set_transform(Vector2(x-640,0),0,Vector2(face,1)*sim.FX_UNIT)
	draw_texture_rect_region(atlases[move],Rect2(-384,-810,1536,960),region)

func inferno_x(f):
	var reach = clampf((sim.fighters[1-sim.fighters.find(f)].x-f.x)*f.face,148.,415.)
	if f.age>=98: return f.get("blast_x",f.x+f.face*reach)
	return f.x+f.face*lerpf(105.,reach,smoothstep(55.,70.,f.age))

func inferno(f):
	if f.age>=8 and f.age<64:
		var a = f.age-8
		paint("SpectralMarch",a,f.x-f.direction*568*smoothstep(.34,.66,a/56.),f.direction)
	if f.veil>.15:
		var eyes = clampf((f.veil-.15)/.55,0.,1.)
		draw_set_transform(Vector2(f.x-640,-254),0,Vector2.ONE)
		for s in [-1.,1.]:
			var ep = Vector2(s*14.,0.)
			draw_texture_rect(dust_sprite,Rect2(ep-Vector2(36,36),Vector2(72,72)),false,Color(1.,.22,.06,.75*eyes))
			draw_circle(ep,6.5,Color(1.,.20,.08,eyes))
			draw_circle(ep,3.0,Color(1.,.96,.66,eyes))
		draw_set_transform(Vector2.ZERO)
	if f.age<49 or f.age>=118: return
	var sample = 56+2*(int(f.age/2)%4)
	var anchor = 709.+(sample-56)*606./35.28
	if f.age>=98:
		sample = 92+f.age-98
		anchor = 1315.
	var scale_fx = (.25+.92*smoothstep(49.,70.,f.age)+.56*smoothstep(70.,98.,f.age)+.84*smoothstep(98.,105.,f.age)+.1*sin(f.age*.9))*sim.FX_UNIT
	var ox = inferno_x(f)-640.
	draw_set_transform(Vector2(ox,-245),0,Vector2(f.face,1)*scale_fx)
	draw_texture_rect_region(atlases.Purification,Rect2(-anchor,-448,1536,960),region_at(sample))
	# Swirling embers converging into the orb and bursting on detonation.
	var blast = f.age>=98
	var str_e = smoothstep(49.,66.,f.age)*(1.-smoothstep(98.,117.,f.age))
	draw_set_transform(Vector2(ox,-245),0,Vector2.ONE)
	var orb_r = 165.*(1.45 if blast else 1.)
	for i in 54:
		var ang = i*2.4+f.age*.06
		var frac = fposmod(absf(sin(i*37.17)*43758.54)+f.age*.032,1.)
		var d = orb_r*(.35+.65*frac) if blast else orb_r*(1.-frac*.68)
		var pt = Vector2(cos(ang)*d,sin(ang)*d-frac*44.)
		var col = Color("#ff5112") if i%3 else Color("#ffce60")
		col.a = clampf(str_e*(1.-frac),0.,1.)
		draw_line(pt,pt*(.78 if blast else .93)+Vector2(0,3.),col,1.8+float(i%3),true)
	draw_set_transform(Vector2.ZERO)

func draw_barrage_slashes():
	for sl in barrage_slashes:
		var t = float(sl.age)/float(sl.max_age)
		var fade = pow(1.-t,1.5)
		var r = (245. if sl.finisher else 148.)*(.58+.52*sqrt(t))
		var thick = (24. if sl.finisher else 13.)*fade
		draw_set_transform(sl.pos,sl.angle,Vector2(sl.dir,1.))
		draw_arc(Vector2(-r*.35,0),r,-.88,.88,24,Color(.95,.75,.46,.52*fade),thick*1.65,true)
		draw_arc(Vector2(-r*.35,0),r,-.82,.82,24,Color(.69,.92,1.,.78*fade),thick*.85,true)
		draw_arc(Vector2(-r*.35,0),r,-.72,.72,20,Color(1.,.98,.88,.95*fade),maxf(2.,thick*.32),true)
		var sparks_n = 36 if sl.finisher else 16
		for i in sparks_n:
			var a = i*2.4
			var dist = (28.+r*(.32+fposmod(absf(sin(i*53.93)*7825.),1.)*.85))*t
			var p = Vector2(cos(a)*dist,sin(a)*dist*.68+48.*t*t)
			var col = Color("#f3bf75") if i%3 else Color("#b0eaff")
			col.a = fade
			draw_line(p*.78,p,col,1.5+float(i%3),true)
	draw_set_transform(Vector2.ZERO)

func judgment(f):
	for j in 4:
		var age = f.age-roundi(sim.clip(f).hits[j].at_tick)
		if age< -18 or age>=52: continue
		var base = Vector2(sim.pillar_x(f,j)-640,0)
		var size = .66+j*.09
		var sample = clampf(42.+age*(1.28 if j==3 else 2.2),0.,110.)
		var fade = smoothstep(-18.,-3.,age)*(1.-smoothstep(22.,52.,age))
		draw_set_transform(base,0.,Vector2.ONE)
		draw_texture_rect(dust_sprite,Rect2(-175,-42,350,84),false,Color(1.,.32,.04,.94*fade))
		draw_set_transform(base,0.,Vector2(f.direction*size*(1.4 if j==3 else 1.),size))
		draw_texture_rect_region(atlases.Hellfire,Rect2(-735,-807,1536,960),region_at(sample),Color(1.,1.,1.,fade))
		if age<0: continue
		draw_set_transform(base,0.,Vector2.ONE)
		for k in (64 if j==3 else 25):
			var time = age+(k%6)
			var p = Vector2(sin(k*4.2)*time*5.,-time*(12.+k%15)+.31*time*time)
			if p.y<0:
				draw_line(p,p+Vector2(0,8.+k%18),Color(1.,.38+.06*(k%9),.09,fade),1.+k%3,true)

func tempest(f):
	var t = f.age
	var origin = Vector2(f.x-640.,0.)
	var wind = smoothstep(7.,28.,t)*(1.-smoothstep(91.,112.,t))
	if wind>0.:
		var sample = 20.+fposmod(t-20.,32.)
		draw_set_transform(origin+Vector2(f.face*90,0),0,Vector2(f.face*.94,.84))
		draw_texture_rect_region(atlases.IronCyclone,Rect2(-785,-810,1536,960),region_at(sample),Color(1.,1.,1.,wind))
		draw_set_transform(origin,0,Vector2(f.face,1))
		# Tapering ribbons spiral up from the ground to the chains.
		for strand in 4:
			var points = PackedVector2Array()
			var colors = PackedColorArray()
			for j in 49:
				var u = j/48.
				var a = t*.24+strand*PI*.5-u*5.2
				var h = .07+.87*u
				var radius = 96.+h*233.
				points.append(Vector2(82.+cos(a)*radius,-h*557.+sin(a)*54.))
				colors.append(Color(.7,.91,1.,wind*sin(u*PI)*(.32+.28*sin(a))))
			draw_polyline_colors(points,colors,2.4,true)
			for j in colors.size():
				colors[j] *= Color(.5,.8,1.,.23)
			draw_polyline_colors(points,colors,17.,true)
		for k in 106:
			var p = fposmod(k*.618+t*.017,1.)
			var a = k*2.4+t*.23
			var r = 126.+p*197.
			var point = Vector2(94.+cos(a)*r,-p*525.+sin(a)*39.)
			var tail = Vector2(94.+cos(a-.19)*r,point.y+9.)
			var c = Color("aeeaff") if k%4 else Color("ffd462")
			c.a = wind*sin(p*PI)*(.6 if sin(a)>0 else .19)
			draw_line(point,tail,c,1.+k%2,true)
	if t>=92 and t<165:
		var age = t-112.
		paint("GroundBreaker",25.+age,f.x+f.face*95.,f.face)
		ground_burst(f,age,sim.SLAM_TRAVEL)

func _draw():
	if sim.wall_burst and sim.round_over=="":
		draw_wall_burst(sim.wall_burst,sim.tick-sim.wall_burst.tick)
	for fighter in sim.fighters:
		if fighter.action=="DriveImpact": draw_drive(fighter)
		if sim.Drive.surge_energy(sim,fighter)>0. and sim.round_over=="": draw_rush(fighter)
		if fighter.action=="Parry": draw_deflect(fighter)
		if fighter.overload and sim.round_over=="": draw_overload(fighter)
		if fighter.action=="Dizzy": draw_birds(fighter)
	for f in sim.fighters:
		if f.action in sim.SPECIALS.Nazy:
			preload("res://nazy_fx.gd").paint(self,f,sim.clip(f))
			continue
		if f.action=="JudgmentDay": judgment(f)
		if f.action=="Tempest": tempest(f)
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
	draw_barrage_slashes()
	for e in embers:
		var age = sim.tick-e.born
		var pos = e.pos+e.vel*age+Vector2(0,.026*age*age)
		var fade = 1.-smoothstep(3.,32.,age)
		draw_circle(pos,3.8,Color(1.,.18,.015,.21*fade))
		draw_line(pos,pos+e.vel*.8,Color(1.,.44+.4*fade,.12,.95*fade),1.6,true)


func ground_burst(f,age,travel):
	if age<0 or age>=36: return
	# Chain contact and wave travel use the same coordinates as the hit test.
	var slam = f.action=="Tempest"
	var origin = Vector2(f.x-640+f.face*(sim.SLAM_ORIGIN if slam else 272*sim.FX_UNIT),-4)
	var size_factor = 2.45 if slam else [1.,1.32,1.75][f.power]
	# Fan out from the chain tip, then let the leading jet follow the shockwave.
	for j in 3:
		var t = age-[0.,2.,5.][j]
		if t<0. or t>=16.: continue
		var anchor = origin+Vector2(f.face*(0. if j==0 else sim.WAVE_DISTANCE*minf(1.,age/travel)*[0.,.48,1.][j]),0)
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
		var base = sim.WAVE_DISTANCE*start/travel/size_factor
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
func draw_wall_burst(w,t):
	if t>=37: return
	draw_set_transform(Vector2(w.x-640+w.dir*92,-258),0,Vector2(-w.dir,1))
	var strength = 1.32 if w.boost else 1.
	var glow = Color("ff7735" if w.boost else "ffdb92")
	var flash = 1.-smoothstep(0.,11.,t)
	draw_texture_rect(dust_sprite,Rect2(-106,-260,212,520),false,Color(glow,.96*flash))
	for j in (112 if w.boost else 80):
		var age = t-j%5
		if age<0: continue
		var fade = 1.-smoothstep(5.,22.+j%12,age)
		var velocity = Vector2(2.+fposmod(j*6.37,12.),sin(j*3.77)*11.-2.)*strength
		var pos = Vector2(0.,sin(j*7.2)*116.)+velocity*age+Vector2.DOWN*age*age*.45
		if pos.y>258.:continue
		if j%4==0:
			var radius = Vector2(1.,.72)*(31.+age*2.7)
			draw_texture_rect(dust_sprite,Rect2(pos-radius,2.*radius),false,Color(.91,.67,.46,.39*fade))
		elif j%3==0:
			var axis = Vector2.from_angle(j+age*.24)*(3.+j%6)
			var side = axis.orthogonal()*.64
			draw_colored_polygon(PackedVector2Array([pos+axis,pos-axis+side,pos-side]),Color(.25,.15,.12,fade))
			draw_line(pos+axis,pos-side,Color(glow,.8*fade),1.5,true)
		else:
			draw_circle(pos,2.+j%3,Color(glow,fade))
			draw_circle(pos,7.,Color(glow,.19*fade))
	draw_set_transform(Vector2.ZERO)

func draw_overload(f):
	var origin = Vector2(f.x-640,-f.y)
	for j in 35:
		var u = fposmod(f.drive*(.008+.002*(j%4))+j*.618,1.)
		var dx = (1 if j%2 else -1)*(52.+104.*u+22.*sin(j+u*5.))
		var p = origin+Vector2(dx,-26.-j*79%260-105.*u)
		var alpha = sin(u*PI)*(.6+.4*cos(j+u*8.))
		draw_circle(p,6.+j%5,Color(1.,.18,.03,.19*alpha))
		draw_circle(p,1.5+j%3,Color(1.,.65,.21,alpha))

func draw_deflect(f):
	var t = sim.tick-f.parry_start
	draw_set_transform(Vector2(f.x-640,-197),0,Vector2(f.face,1))
	for j in 108:
		var u = fposmod(t*(.009+.002*(j%5))+j*.618,1.)
		var radius = 180.+sin(j*51.7+t*.09)*32.
		var p = Vector2(-48,0)+Vector2.from_angle(1.42-2.84*u)*radius
		var glow = sin(PI*u)*(.68+.32*cos(t*.27+j))
		var size = 1.+(j%6)*.68
		draw_circle(p,size*3.,Color(.02,.28,1.,glow*.21))
		draw_circle(p,size,Color(.18,.79,1.,glow))
		if j%3==0: draw_circle(p,size*.6,Color(.89,1.,1.,glow))
	draw_set_transform(Vector2.ZERO)

func draw_rush(f):
	draw_set_transform(Vector2(f.x-640,0),0,Vector2(f.direction,1))
	var strength = sim.Drive.surge_energy(sim,f)
	var phase = f.age+maxf(0.,f.surge_phase)
	for j in 38:
		var t = fposmod(j*.618+phase*.066,1.)
		var pos = Vector2(70.-t*395.,-15.-fposmod(j*113.,349.)-t*t*36.)
		var length_px = (28.+j%8*15.)*strength
		var alpha = (1.-t)*strength
		draw_line(pos,pos-Vector2(length_px,0),Color(.02,1.,.37,alpha*.42),5.,true)
		draw_line(pos,pos-Vector2(length_px*.7,0),Color(.68,1.,.85,alpha),1.6,true)
		draw_circle(pos,2.+j%3,Color(.22,1.,.41,alpha))
	draw_set_transform(Vector2.ZERO)

func draw_drive(f):
	var t=f.age
	var u=smoothstep(0.,26.,t)*(1.-smoothstep(28.,45.,t))
	if u<=0.:return
	var hot=f.id=="KKK"
	var ink=Color("ff3510" if hot else "176aff")
	var core=Color("ffce56" if hot else "86faff")
	draw_set_transform(Vector2(f.x-640,-225),0,Vector2(f.face,1))
	for j in 125:
		var k=fposmod(j*.618+t*.035,1.)
		var h=sin(j*3.1+1.)*135.
		var p=Vector2(158.*u-k*360.,h*(.35+k)+16.*sin(t*.4+j))
		p.y+=sin(j*16.1+t*.15)*28.-k*k*36.
		var alpha = u*(1.-k)
		var size = (2.+j%7)*(.4+.6*alpha)
		draw_circle(p,size*2.5,Color(ink,.24*alpha))
		draw_circle(p,size,Color(ink,alpha))
		draw_circle(p,size*.57,Color(core,alpha))
	draw_set_transform(Vector2.ZERO)

func draw_birds(f):
	for j in 3:
		var a=sim.tick*.14+j*TAU/3.
		var p=Vector2(f.x-640+cos(a)*64,-386+sin(a)*14+4.*sin(3.*a))
		var s=1.+sin(a)*.18
		draw_set_transform(p,0.,Vector2(-1 if sin(a)>0 else 1,1)*s)
		var gold=Color("ffdb39")
		draw_circle(Vector2.ZERO,11.,Color("623114"))
		draw_circle(Vector2.ZERO,9.,gold)
		draw_colored_polygon(PackedVector2Array([Vector2(7,-3),Vector2(17,0),Vector2(7,4)]),Color("ff841d"))
		draw_circle(Vector2(4,-3),2.,Color.BLACK)
		draw_line(Vector2(-4,1),Vector2(-14,8*sin(f.age*.7+j)),Color("fff1a0"),6.,true)
	draw_set_transform(Vector2.ZERO)
