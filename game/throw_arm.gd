extends Polygon2D

# Seams follow the inner edge of the near sleeve or wrist. Keys are zero-based
# source frames, so hitstop and retiming keep the mask on the same drawing.
const FRONT = {
	9:[155,65,191,77,190,101,175,111,163,111,147,121,126,133],
	14:[151,70,181,86,181,107,163,114,151,115,144,131,136,146],
	16:[143,75,168,88,172,108,159,114,141,115,140,132,134,148],
	17:[132,79,156,88,161,110,146,118,132,120,132,136,128,150],
	19:[119,91,125,103,129,117,120,125,102,134,101,151,96,162],
	24:[119,91,125,103,129,117,120,125,102,134,101,151,94,171],
	27:[137,73,144,82,145,98,133,109,117,120,116,132,109,147],
	29:[150,51,156,65,156,79,145,85,134,91,131,113,130,134],
	30:[154,25,163,38,161,54,151,63,145,70,145,91,146,110],
	31:[153,10,162,20,161,36,151,45,152,57,152,72,151,88],
	34:[154,0,162,10,160,29,150,40,153,51,160,65,156,76],
	41:[154,0,162,10,160,29,150,40,153,51,160,65,156,76],
	42:[164,12,179,25,172,43,161,52,159,63,160,82,158,98]
}
const BACK = {
	8:[148,71,157,92,154,107,132,117,121,123,118,151],
	10:[153,71,160,88,161,101,137,116,133,127,138,147],
	11:[155,70,162,86,162,100,146,112,150,125,158,147],
	12:[155,70,163,85,162,101,155,112,158,128,161,147],
	14:[159,68,162,82,162,102,157,110,164,128,166,146],
	17:[176,65,177,80,176,101,176,113,175,133,174,151]
}
const SKULL = {
	7:[103,30,106,58,108,78,108,105,143,127,147,186],
	9:[104,30,110,58,112,78,113,105,143,127,147,186],
	11:[108,30,114,58,116,78,115,105,140,119,150,175],
	26:[108,30,114,58,116,78,115,105,140,119,150,175],
	30:[174,35,168,75,152,94,139,112,162,135,182,193],
	38:[174,35,168,75,152,94,139,112,162,135,182,193]
}
# Iron Swing crosses in front of the torso. Trace only the foreground arm.
const SWING = {
	10:[91,78,125,68,149,84,199,89,210,106,195,119,148,121,98,106],
	11:[102,70,134,68,159,77,209,68,215,81,211,98,166,107,112,98],
	12:[111,66,138,62,169,70,197,64,207,78,202,92,167,105,116,100],
	13:[111,66,138,62,169,70,194,61,201,75,197,91,167,105,116,100],
	14:[112,67,140,63,164,68,184,58,194,73,190,88,157,101,119,100],
	15:[113,68,140,64,158,68,179,58,191,72,184,89,145,104,121,100],
	19:[113,68,140,64,155,68,177,57,187,72,181,89,145,104,121,100],
	22:[104,68,131,64,154,68,177,57,187,72,181,89,144,104,112,101],
	23:[91,68,123,66,158,68,180,59,190,75,183,90,151,102,102,102],
	24:[53,68,81,65,114,75,149,65,161,80,150,95,113,101,60,101],
	25:[22,67,62,61,83,74,105,72,117,83,108,97,86,99,30,101]
}

func _ready():
	z_index = -2
	hide()

func apply(sprite,move,index):
	var keys = FRONT if move.collar() else BACK if move.shoulder() else SKULL if move.headbutt() else SWING
	if index<keys.keys().front() or index>keys.keys().back(): return
	var a = keys.keys().front()
	var b = a
	for key in keys:
		b = key
		if b>=index: break
		a = b
	var t = 0. if a==b else float(index-a)/(b-a)
	var outline = PackedVector2Array()
	if not move.swing(): outline.append_array(PackedVector2Array([Vector2.ZERO,Vector2(350,0)]))
	for j in range(0,keys[a].size(),2):
		var point = Vector2(keys[a][j],keys[a][j+1]).lerp(Vector2(keys[b][j],keys[b][j+1]),t)
		# Reference crop starts at (160,80) on the 512px atlas, at 80% scale.
		outline.append(Vector2(160,80)+point*1.25)
	if not move.swing():
		outline.append(Vector2(430,512))
		outline.append(Vector2(0,512))
	var coords = PackedVector2Array()
	for j in outline.size():
		coords.append(sprite.region_rect.position+outline[j])
		outline[j]-=sprite.region_rect.size*.5
	texture = sprite.texture
	material = sprite.material
	transform = sprite.transform
	modulate = sprite.modulate
	polygon = outline
	uv = coords
	show()
	sprite.z_index = -4
