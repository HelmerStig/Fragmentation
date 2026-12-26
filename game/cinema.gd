extends Node2D
# All positions are in the 1280x720 combat plane before the global CRT pass.
const ROOT = "res://generated/cinema/"
var cells = {}
var pages = {}
var glow
var t = 0
var fire = false
var frame_key = ""
var flip = 1
var hit_time = 0
var power = 0.
var end_hit = 0
var timer = 0.
var shade = Color.WHITE
var cut = false
var opener = Vector2.ZERO
var rival = Vector2.ZERO
var wall_age = 100
var floor_age = 100
var wall_pos = Vector2.ZERO
var floor_pos = Vector2.ZERO
var links = []

func _ready():
	for side in [false,true]:
		links.append(make_link(side))
	cells = JSON.parse_string(FileAccess.get_file_as_string(ROOT+"cells.json"))
	for c in cells.values():
		if not pages.has(c[0]): pages[c[0]] = load(ROOT+str(int(c[0]))+".png")
	hide()

func active(sim):
	for f in sim.fighters:
		if f.action in sim.LEVEL_THREE and f.super_contact: return f
	return null

func orbit(camera,sim):
	var f = active(sim)
	if f==null: return
	var age = f.age
	var k = f.action=="BurningCross"
	var yaw = (.39*sin(smoothstep(32.,118.,age)*PI*1.5)+.46*smoothstep(118.,220.,age)) if k else .44*sin(smoothstep(43.,266.,age)*PI*2.7)
	yaw *= f.direction*(1.-smoothstep(228. if k else 264.,268. if k else 304.,age))
	var pivot = Vector3(camera.position.x,1.48,0)
	var pos = pivot+(camera.position-pivot).rotated(Vector3.UP,yaw)
	# No feedback into the normal follow camera's distance.
	camera.position.x = pos.x
	camera.look_at(pivot)
	camera.rotation.z = .07*yaw

func update_shot(view,size,unit):
	var sim = view.sim
	var f = active(sim)
	var air = view.stage.air.material
	var actor = 0 if f!=null and f.id=="KKK" else 1
	t = f.age if f!=null else 0
	fire = actor==0
	end_hit = 228 if fire else 264
	var start = 30 if fire else 40
	var end = 268 if fire else 286
	cut = f!=null and t>=start and t<end
	for i in 2:
		view.sprites[i].visible = not cut
		if cut:
			for shadow in view.projections[i]: shadow.hide()
	view.sparks.visible = not cut
	view.stage.foliage_layer.visible = not cut
	visible = f!=null or (sim.fighters[1].action=="Unchained" and sim.fighters[1].age>=18 and sim.fighters[1].age<37)
	if not visible:
		air.set_shader_parameter("cinema",Vector4.ZERO)
		air.set_shader_parameter("ground_pulse",Vector4.ZERO)
		return
	if f==null:
		f = sim.fighters[1]
		t = f.age
	flip = f.direction
	var other = sim.fighters[1-actor]
	glow = view.effects.dust_sprite
	position = size*.5
	scale = Vector2(unit*flip,unit)
	opener = Vector2(640.+flip*(f.x-640.-view.stage.follow_x),612.)
	rival = Vector2(640.+flip*(other.x-640.-view.stage.follow_x),612.-other.y)
	if not fire and t>=end_hit:
		wall_age = sim.tick-other.get("wall_tick",-100)
		floor_age = sim.tick-other.get("land_tick",-100)
		wall_pos = Vector2(640.+flip*(other.get("wall",0)-640.-view.stage.follow_x),406.-other.get("wall_y",0))
		floor_pos = Vector2(640.+flip*(other.get("land_x",0)-640.-view.stage.follow_x),612.)
	frame_key = f.action+str(int(sim.boxes.pose(sim.clip(f),t).frame))
	hit_time = 1000
	for hit in sim.clip(f).hits:
		if hit.at_tick<=t: hit_time=t-int(hit.at_tick)
	var stop = 21 if t==end_hit else (6 if t<=126 else 2)
	timer = hit_time+(.45*maxi(0,stop-sim.freeze) if hit_time==0 else .45*stop)
	power = exp(-timer*.18) if f.super_contact else 0.
	var final = t>=end_hit
	var ground = Vector2(890,576) if fire else Vector2(582,616)
	var age = t-end_hit
	var gain = 1. if fire else -1.
	if fire and not final:
		age = t-122
		gain = .65
	elif not fire and final and floor_age<44:
		ground = floor_pos
		age = floor_age
	if age<0 or age>=44: gain = 0.
	air.set_shader_parameter("ground_pulse",Vector4((ground.x-640.)*flip,ground.y-360.,age,gain))
	var amount = smoothstep(start-12.,start,t)*(1.-smoothstep(end-8.,end+10.,t)) if f.super_contact else 0.
	var zoom = 0.
	if cut:
		if fire: zoom = .12*smoothstep(112.,174.,t)+.07*smoothstep(174.,223.,t)
		else: zoom = .12*smoothstep(70.,126.,t)+.18*smoothstep(168.,258.,t)
		zoom *= 1.-smoothstep(end_hit,end,t)
	var shake = power*(.016 if final else .006)
	air.set_shader_parameter("finish",Vector4(zoom,clampf(shake*sin(t+timer*6.),-zoom*.4,zoom*.4),-minf(.38*zoom,shake),power*(.48 if final else .19)))
	air.set_shader_parameter("cinema",Vector4(amount,1. if fire else -1.,power,1. if final else 0.))
	var heat = smoothstep(122.,152.,t)*(1.-smoothstep(235.,266.,t))*(.36+.64*smoothstep(223.,231.,t))
	var center = Vector2(.5+flip*(.195 if fire and t>=112 else .03),.73 if fire and t>=112 else .43)
	air.set_shader_parameter("destruction",Vector4(center.x,center.y,t/60.,heat))
	shade = Color(1.,.79,.65) if fire else Color(.98,.94,.88)
	if view.stage.night: shade *= Color(.92,.86,.88)
	queue_redraw()

func reset_transform():
	draw_set_transform(Vector2(-640,-360))

func pose(key,foot,s=1.,mirror=false,tilt=0.,lift=0.,shadow=true):
	var a = cells[key]
	var tex = pages[a[0]]
	var src = Rect2(a[1],a[2],a[3],a[4])
	var base = 494. if a[7]==512 else 617.
	if key.begins_with("BurningCross") and t>=268: base+=48.
	var dest = Rect2(a[5]-a[7]*.5,a[6]-base,a[3],a[4])
	var dir = -1. if mirror else 1.
	if shadow:
		reset_transform()
		draw_texture_rect(glow,Rect2(foot-Vector2(185,32)*s,Vector2(370,64)*s),false,Color(0,0,0,.72))
		draw_set_transform(foot-Vector2(640,360),-.12,Vector2(s*dir,-.18*s))
		draw_texture_rect_region(tex,dest,src,Color(.02,.01,.015,.42))
	draw_set_transform(foot-Vector2(640,360+lift),tilt,Vector2(dir*s,s))
	var zoom_blur = 0.
	if key=="SlaveGuard3602":
		zoom_blur = smoothstep(153.,169.,t)*(1.-smoothstep(171.,174.,t))
	if zoom_blur>0.:
		# Sample the zoom around the incoming fist, leaving the floor shadow sharp.
		var pivot = Vector2(-38.,-350.)
		for i in 11:
			var z = 1.+(i-5.)*.0075*zoom_blur
			var sample_rect = Rect2(pivot+(dest.position-pivot)*z,dest.size*z)
			draw_texture_rect_region(tex,sample_rect,src,Color(shade,1./(i+1.)))
	else:
		draw_texture_rect_region(tex,dest,src,shade)
	reset_transform()

func insert(eyes,p):
	var a = cells[("kkk" if fire else "slave")+("0" if eyes else "1")]
	draw_rect(Rect2(-640,-360,2560,1440),Color("09060b"))
	var w = 1284.+p*205.
	var h = w*405./1244.
	draw_texture_rect_region(pages[a[0]],Rect2(640-w*.5,360-h*.5,w,h),Rect2(a[1],a[2],a[3],a[4]))
	for j in 35:
		var y = 172.+fmod(j*113.,370.)
		var x = fposmod(j*271.+t*39.,1580.)
		draw_line(Vector2(x,y),Vector2(x-75.,y+1),Color(1.,.62,.28,.22),1.6,true)

# Bake soft, rounded iron links once. Keep the two strands on separate draw layers.
func make_link(side):
	var image = Image.create(56,42,false,Image.FORMAT_RGBA8)
	var half_height = 2. if side else 11.
	var corner = minf(8.,half_height)
	var steel = Gradient.new()
	steel.offsets = PackedFloat32Array([0.,.38,.7,1.])
	steel.colors = PackedColorArray([Color("97827a"),Color("4e4041"),Color("2d252b"),Color("51454b")])
	for y in 42:
		for x in 56:
			var p = Vector2(x-27.5,y-20.5)
			var q = p.abs()-Vector2(17.,half_height)+Vector2.ONE*corner
			var d = absf(q.max(Vector2.ZERO).length()+minf(maxf(q.x,q.y),0.)-corner)
			var color = steel.sample(.5+.5*p.y/(half_height+3.))
			color = color.lerp(Color("170f16"),smoothstep(1.4,4.6,d))
			color.a = 1.-smoothstep(2.9,7.3,d)
			image.set_pixel(x,y,color)
	image.generate_mipmaps()
	return ImageTexture.create_from_image(image)

func chain(a,b,sag,far=false,wrap=false):
	if a.distance_to(b)<8.: return
	var n = maxi(2,roundi(a.distance_to(b)/24.))
	var speed = sin(PI*smoothstep(82.,109.,t)) if cut else 1.
	var tint = shade*Color(.81,.75,.73,.92 if far else 1.)
	for j in n:
		var p = (j+.5)/n
		var point = a.lerp(b,p)+Vector2(0,4.*p*(1.-p)*sag)
		var rot = (b-a+Vector2(0,4.*sag*(1.-2.*p))).angle()
		var taper = smoothstep(.70,1.,p) if wrap else 0.
		draw_set_transform(point-Vector2(640,360),rot,Vector2(.94-.24*taper,.94))
		var blur = (.9 if far else .45)+speed*(1.+p*2.7)
		if wrap:
			blur *= .56
			draw_texture(links[j%2],Vector2(-28,-17),Color(.045,.018,.014,.48))
		for s in [-1,1]:
			draw_texture(links[j%2],Vector2(-28+s*blur,-21+s*.7),Color(tint,.24))
		draw_texture(links[j%2],Vector2(-28,-21),Color(tint,tint.a*.85))
	reset_transform()

func rupture(center,age,hot):
	var fade = 1.-smoothstep(12.,44.,age)
	if age<0 or fade<=0: return
	var c = Color("ff5216") if hot else Color("81ddff")
	for j in 116:
		var v = Vector2(sin(j*2.4)*(8.+j%22),-8.-j%24)
		var p = center+age*v+Vector2(0,.61*age*age)
		if p.y>center.y+12: continue
		var r = 2.+j%7
		if j%3:
			draw_line(p,p-v*.75,Color(c,fade),2.,true)
			draw_circle(p,2.,Color(1.,.94,.62,fade))
		else:
			draw_colored_polygon(PackedVector2Array([p,p+Vector2(-r,r),p+Vector2(r,r*2.),p+Vector2(1.6*r,-r)]),Color(.15,.077,.05,fade))
			draw_line(p,p+Vector2(-r,r),Color(c,fade),2.,true)

func burst(pos,age,hot):
	if age<0 or age>28: return
	var p = age/28.
	var c = Color("ff4c11") if hot else Color("72dfff")
	var radius = 65.+470.*(1.-pow(1.-p,3))
	draw_texture_rect(glow,Rect2(pos-Vector2.ONE*radius,Vector2.ONE*radius*2.),false,Color(c,.85*(1.-p)))
	draw_arc(pos,radius,0,TAU,96,Color(c,.6*(1.-p)),12.,true)
	for i in 54:
		var ray = Vector2.from_angle(i*2.4)
		var tip = pos+ray*radius*(.37+(i*29%75)*.01)
		draw_line(tip,tip-ray*(24.+i%56),Color(1.,.86,.51,1.-p),2.+i%4,true)
	var core = (92. if t>=end_hit else 48.)*pow(1.-p,4.)
	draw_texture_rect(glow,Rect2(pos-Vector2.ONE*core,Vector2.ONE*core*2.),false,Color(1.,.96,.79,.85*(1.-p)))

func suspension(ground,base,energy):
	if energy<=0.: return
	var pulse = .9+.1*sin(t*.31)
	var blue = Color(.025,.25,1.,energy*pulse)
	draw_texture_rect(glow,Rect2(ground-Vector2(184,40),Vector2(368,80)),false,blue)
	draw_texture_rect(glow,Rect2(base-Vector2(95,88),Vector2(190,166)),false,blue)
	for i in 48:
		var u = fposmod(i*.618+t*(.016+.002*(i%6)),1.)
		var angle = 2.4*i+t*.062
		var radius = lerpf(125.,21.,u)
		var p = ground.lerp(base,u)+Vector2(cos(angle)*radius,sin(angle)*radius*.16-38.*u*u)
		var alpha = energy*sin(u*PI)
		var tail = Vector2(cos(angle)*6.,4.+i%13)
		draw_line(p,p+tail,Color(.16,.55,1.,alpha*.78),1.6,true)
		draw_circle(p,1.+i%3*.45,Color(.65,.94,1.,alpha))

func ritual():
	if t<56:
		insert(false,smoothstep(30.,56.,t))
		return
	if t<90:
		var p = smoothstep(56.,90.,t)
		pose("KKKGuard36015",Vector2(385.+64.*p,684.+54.*p),1.25+.22*p)
		pose("SlaveGuard3609",Vector2(1070.,957.+110.*p),2.+.45*p)
		return
	if t<112:
		insert(true,smoothstep(90.,112.,t))
		return
	var ground = Vector2(890,576)
	var rise = smoothstep(122.,152.,t)
	var launch = clampf((t-174.)/28.,0.,1.)
	var blast = t-228
	var lift = smoothstep(148.,163.,t)*(42.+4.*sin((t-150)*.155))
	var base = ground-Vector2(0,lift)
	var energy = smoothstep(134.,159.,t)*(1.-smoothstep(226.,236.,t))
	var a = cells.wood
	var h = 525.*rise-lift*.58
	var w = 418.*(1.-lift*.58/525.)
	var exit = smoothstep(233.,265.,t)
	if rise>0 and blast<8:
		draw_texture_rect(glow,Rect2(ground-Vector2(380,h+80),Vector2(760,h+160)),false,Color(1.,.23,.03,.77*rise))
		draw_texture_rect_region(pages[a[0]],Rect2(base.x-w*.5,base.y-h,w,h),Rect2(a[1],a[2],a[3],a[4]*rise))
		rupture(ground,(t-122)*.72,true)
		suspension(ground,base,energy)
	var from = Vector2(647.,600.)
	var to = ground-Vector2(0,66.+lift*.6)
	if t<=174:
		pose("SlaveGuard3602",from,.81)
	elif t<228:
		var p = from.lerp(to,launch*(1.22-.22*launch))
		pose("SlaveFrontAirRecoil"+str(mini(24,(t-176)/2)),p,.81-.12*launch,false,0.,300.*launch*(1.-launch),false)
		if t>=202:
			for side in [-1,1]:
				var wrist = ground+Vector2(158*side,-360.-lift*.6)
				chain(wrist-Vector2(22,16),wrist+Vector2(22,15),4.)
				draw_circle(wrist,7.,Color("ffd76a"))
	else:
		var p = clampf(blast/40.,0.,1.)
		pose("SlaveAirHurt"+str(mini(27,blast/2)),to.lerp(rival,p),.7+.12*sin(p*PI),true,-.18*sin(p*PI),230.*p*(1.-p),false)
		rupture(ground,blast,true)
		burst(ground-Vector2(0,245),blast+timer*float(blast==0),true)
	var x = 278.+171.*smoothstep(153.,174.,t)
	pose(frame_key,Vector2(x,680.).lerp(opener,exit),1.11-.37*exit)
	if t>=174 and t<187: burst(Vector2(620,314),2.*(t-174),true)
	if t>=202 and t<215: burst(ground-Vector2(0,254),2.*(t-202),true)

# Torso edges at source row 376 in mirrored UnchainedDrag poses, excluding sleeves.
const WAIST = [
	Vector2(-28,122),Vector2(-28,122),Vector2(-28,122),Vector2(-28,123),
	Vector2(-28,122),Vector2(-28,122),Vector2(-28,122),Vector2(-28,122),
	Vector2(-111,38),Vector2(-120,18),Vector2(-120,18),Vector2(-128,10),
	Vector2(-128,10),Vector2(-138,1),Vector2(-147,-7),Vector2(-157,-14),
	Vector2(-165,-21),Vector2(-184,-39),Vector2(-205,-60),Vector2(-241,-94)]

func haul():
	var i = (t-70)/2
	var pull = smoothstep(82.,109.,t)
	var size = 1.41-.33*pull
	var foot = Vector2(1004.-399.*pull,794.-135.*pull)
	var edges = WAIST[i]*size
	# Keep the far hip clear of the pulling hand as the torso folds forward.
	foot.x = maxf(foot.x,548.-edges.x)
	var waist = foot.y-241.*size
	var turn = Vector2(foot.x+edges.y-4.,waist)
	var near = Vector2(foot.x+edges.x+3.,waist+6.)
	var hands = smoothstep(86.,94.,t)
	var high = Vector2(497,239).lerp(Vector2(391,348),hands)
	var low = Vector2(376,262).lerp(Vector2(149,358),hands)
	var tension = 1.-pull
	pose(frame_key,Vector2(279.,666.),1.16,true)
	chain(high,turn,36.*tension+5.,true)
	pose("KKKUnchainedDrag"+str(i),foot,size,true)
	chain(low,near,38.*tension+8.)
	chain(near,turn,22.*size,false,true)
	# Foreshortened return link at the tangent where the chain disappears behind the robe.
	draw_set_transform(turn-Vector2(640,360),-.23,Vector2(.38,.93))
	draw_texture(links[0],Vector2(-28,-21),shade*Color(.56,.51,.49))
	reset_transform()

func barrage():
	if t<70 or (t>=140 and t<170):
		insert(t>=140,smoothstep(0.,30.,t-(140 if t>=140 else 40)))
		return
	if t<110:
		haul()
		return
	if t<140:
		var p = smoothstep(110.,126.,t)
		pose("KKKUnchainedGut"+str((t-110)/2),Vector2(864.-154.*p,682.),1.23,true)
		pose(frame_key,Vector2(276.+85.*p,774.),1.46,false,.19*p)
		if t>=126: burst(Vector2(660,368),(t-126)*1.8,false)
		return
	var hit = maxf(0.,1.-hit_time/11.)
	var launch = smoothstep(264.,286.,t)
	var foot = Vector2(764.+48.*hit,632.).lerp(rival,launch)
	if t<264:
		var high = t<192 or (t>=208 and t<222) or t>=234
		var key = "KKKHurtHigh" if high else "KKKHurtMedium"
		pose(key+str(8+mini(12,hit_time)),foot,.98,true,.13*hit)
	else:
		pose("KKKAirHurt"+str((t-264)/2),foot,.95-.21*launch,true,.31*sin(launch*PI),165.*sin(launch*PI),false)
	var scale_actor = 1.28 if t>=254 else 1.02
	pose(frame_key,Vector2(440.+45.*hit,632.).lerp(opener,launch),scale_actor)
	if t>=264:
		rupture(Vector2(582.,616.),t-264,false)
		burst(Vector2(680.,272.),t-264+timer*float(t==264),false)
	elif hit>0.:
		var pos = Vector2(675.,310. if t<192 or t>=234 else 406.)
		for j in 35:
			var dir = Vector2.from_angle(j*2.4)
			var tip = pos+dir*(47.+j%9*13.)*(1.2-hit)
			draw_line(pos.lerp(tip,.43),tip,Color(1.,.78,.41,hit),3.,true)
			var drop = pos+Vector2(1.3+dir.x,dir.y-.55)*112.*(1.-hit)
			draw_line(drop,drop-Vector2(16,dir.y*9.),Color(.7,.02,.025,hit),4.,true)

func _draw():
	reset_transform()
	if not fire and t>=264 and wall_age<28: burst(wall_pos,wall_age,false)
	if not cut:
		if not fire and t>=18 and t<40:
			var p = smoothstep(18.,36.,t)
			var a = opener+Vector2(109,-230)
			chain(a,a.lerp(rival-Vector2(0,205),p),42.*p)
		if not fire and t>=286 and floor_age<44: rupture(floor_pos,floor_age,false)
		return
	if fire: ritual()
	else: barrage()
