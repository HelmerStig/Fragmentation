extends Node2D
var sim
var atlases = {}

func _ready():
	for moves in sim.SPECIALS.values():
		for move in moves:
			atlases[move] = load("res://generated/fx-"+move+".png")

# The demo draws in a 768px character cell, with 192px of headroom in the FX atlas.
func paint(move,age,x,face):
	var index = floori(age*.5)
	var region = Rect2(index%8*512,index/8*320,512,320)
	draw_set_transform(Vector2(x-640,0),0,Vector2(face,1)*sim.FX_UNIT)
	draw_texture_rect_region(atlases[move],Rect2(-384,-810,1536,960),region)

func _draw():
	for f in sim.fighters:
		if not atlases.has(f.action): continue
		if f.action=="Purification" and f.age>=sim.clip(f).impact_tick: continue
		var x = f.x
		if f.action in ["SpectralMarch","PhantomKick"]:
			var p = f.age/(sim.clip(f).impact_tick/.7 if f.action=="PhantomKick" else float(sim.clip(f).duration_ticks))
			x -= f.face*768*sim.FX_UNIT*smoothstep(.34,.66,p)
		paint(f.action,f.age,x,f.face)
	for shot in sim.shots:
		var elapsed = shot.age*shot.speed
		var sample = minf(34,elapsed) if shot.burst<0 else 36+shot.burst
		var shift = (elapsed-minf(35.28,floorf(sample/2.)*2.))*606/35.28
		paint("Purification",minf(111,56+sample),shot.x+shot.dir*shift*sim.FX_UNIT,shot.dir)
