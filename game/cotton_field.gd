extends Node2D

const ROOT = "res://generated/"
var textures = {}
var drift := 0.0:
	set(value):
		if drift != value:
			drift = value
			queue_redraw()

func _ready():
	for name_id in ["day_oaks","cotton_bush","plantation_mansion","cotton_wagon","ground_dry","cotton_sacks"]:
		textures[name_id] = load(ROOT+name_id+".png")

func prop(id,x,y,w,h,tint=Color.WHITE):
	draw_texture_rect(textures[id],Rect2(x,y,w,h),false,tint)

func _draw():
	draw_rect(Rect2(0,0,1280,720),Color("ffdaa0"))
	draw_circle(Vector2(830+drift,182),75,Color("fff3c9"))
	prop("day_oaks",-100+drift,45,1440,480,Color("efc9aa"))
	prop("plantation_mansion",601+drift,63,512,384,Color("ffdbb6"))
	for i in 9:
		prop("cotton_bush",i*185-200+drift*2,305,224,174,Color("f4d0a5"))
	draw_rect(Rect2(0,0,1280,460),Color(1,.72,.44,.17))
	draw_texture_rect(textures.ground_dry,Rect2(0,445,1280,275),true,Color("f2bb86"))
	prop("cotton_wagon",-104+drift*2,215,390,293)
	prop("cotton_sacks",1084+drift*2,288,240,240)
