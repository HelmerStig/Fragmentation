extends Node2D

const COLORS = {"head":Color("ffce55"),"body":Color("ff2ec4"),"legs":Color("49efa5")}
const HEIGHT = 6
const ALPHA = 108 # ceil(255 * 0.42)
var cache = {}
var sheet: Image
var sheet_path = ""
var current = ""
var bands = []
var parts = []
var strikes = []
var origin = Vector2.ZERO

func update_pose(sprite,store,clip,frame):
	var key = store.key(clip,frame)
	if key==current: return
	current = key
	parts = store.list(0,clip,frame)
	strikes = store.list(1,clip,frame)
	origin = sprite.region_rect.size*.5
	var region = Rect2i(sprite.region_rect)
	var cell = [clip.texture,region]
	if not cache.has(cell):
		if sheet_path!=clip.texture:
			sheet_path = clip.texture
			sheet = sprite.texture.get_image()
			if sheet.is_compressed(): sheet.decompress()
		cache[cell] = scan(sheet.get_region(region))
	bands = cache[cell]
	queue_redraw()

static func scan(image: Image):
	var bounds = image.get_used_rect()
	image.convert(Image.FORMAT_RGBA8)
	var pixels = image.get_data()
	var width = image.get_width()
	var result = []
	for y in range(bounds.position.y-bounds.position.y%HEIGHT,bounds.end.y,HEIGHT):
		var height = mini(HEIGHT,image.get_height()-y)
		var start = -1
		for x in range(bounds.position.x,bounds.end.x+1):
			var solid = false
			if x<bounds.end.x:
				for dy in height:
					if pixels[((y+dy)*width+x)*4+3]>=ALPHA:
						solid = true
						break
			if solid and start<0:
				start = x
			elif not solid and start>=0:
				if x-start>=3: result.append(Rect2(start,y,x-start,height))
				start = -1
	return result

func band_color(center):
	var best = INF
	var color = COLORS.body
	for part in parts:
		var c = part.capsule
		var near = Geometry2D.get_closest_point_to_segment(center,Vector2(c[0],c[1]),Vector2(c[2],c[3]))
		var distance = center.distance_to(near)-c[4]
		if distance<best-.001:
			best = distance
			color = COLORS.get(part.id,COLORS.body)
	return color

func _draw():
	draw_set_transform(-origin)
	for band in bands if not parts.is_empty() else []:
		var center = band.get_center()
		var color = band_color(center)
		draw_rect(band,Color(color,.14))
		draw_line(Vector2(band.position.x,center.y),Vector2(band.end.x,center.y),color,1.)
	for part in parts+strikes:
		var c = part.capsule
		var a = Vector2(c[0],c[1])
		var b = Vector2(c[2],c[3])
		var outline = PackedVector2Array()
		for j in 48:
			var v = Vector2.RIGHT.rotated(TAU*j/48.)
			outline.append((a if v.dot(a-b)>=0 else b)+v*c[4])
		outline.append(outline[0])
		var hit = part in strikes
		if hit: draw_colored_polygon(outline,Color(1,.04,.03,.35))
		draw_polyline(outline,Color.ORANGE_RED if hit else COLORS.get(part.id,COLORS.body),2.,true)
