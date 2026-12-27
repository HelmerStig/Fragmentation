extends RefCounted
# Bake soft, rounded iron links once. Keep the two strands on separate draw layers.
static func make_link(side):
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

static func strand(node,links,a,b,sag,shade,speed,far,wrap,unit=1.):
	if a.distance_to(b)<8.: return
	var n = maxi(2,roundi(a.distance_to(b)/(24.*unit)))
	var tint = shade*Color(.81,.75,.73,.92 if far else 1.)
	for j in n:
		var p = (j+.5)/n
		var point = a.lerp(b,p)+Vector2(0,4.*p*(1.-p)*sag)
		var rot = (b-a+Vector2(0,4.*sag*(1.-2.*p))).angle()
		var taper = smoothstep(.70,1.,p) if wrap else 0.
		node.draw_set_transform(point,rot,unit*Vector2(.94-.24*taper,.94))
		var blur = (.9 if far else .45)+speed*(1.+p*2.7)
		if wrap:
			blur *= .56
			node.draw_texture(links[j%2],Vector2(-28,-17),Color(.045,.018,.014,.48))
		for s in [-1,1]:
			node.draw_texture(links[j%2],Vector2(-28+s*blur,-21+s*.7),Color(tint,.24))
		node.draw_texture(links[j%2],Vector2(-28,-21),Color(tint,tint.a*.85))
	node.draw_set_transform(Vector2.ZERO)

