extends SceneTree
# Run with Godot --headless --path game -s bake_cinema.gd after updating the source sheets.
const OUT = "res://generated/cinema/"
var page = Image.create(4096,4096,false,Image.FORMAT_RGBA8)
var x = 0
var y = 0
var row = 0
var index = 0
var cells = {}
var source = ""
var img
func flush():
	assert(page.save_png(OUT+str(index)+".png")==OK)
	index += 1
	x = 0
	y = 0
	row = 0
	page.fill(Color.TRANSPARENT)
func pack(key,file,r):
	if source!=file:
		source = file
		img = Image.load_from_file(ProjectSettings.globalize_path("res://../"+file+".png"))
		img.convert(Image.FORMAT_RGBA8)
	var cell = img.get_region(r)
	var box = cell.get_used_rect()
	if x+box.size.x+4>4096:
		y+=row
		x=0
		row=0
	if y+box.size.y+4>4096: flush()
	page.blit_rect(cell,box,Vector2i(x+2,y+2))
	cells[key]=[index,x+2,y+2,box.size.x,box.size.y,box.position.x,box.position.y,r.size.x,r.size.y]
	row=maxi(row,box.size.y+4)
	x+=box.size.x+4
func _init():
	DirAccess.make_dir_recursive_absolute(ProjectSettings.globalize_path(OUT))
	var unique = {}
	for m in JSON.parse_string(FileAccess.get_file_as_string("res://generated/moves.json")).moves:
		if m.move in ["AirHurt","HurtMedium","HurtHigh"]:
			for j in mini(32,m.frames.size()):
				var rect = m.frames[j].region
				pack(m.character+m.move+str(j),m.texture.get_basename(),Rect2i(rect[0],rect[1],rect[2],rect[3]))
			continue
		if m.move not in ["BurningCross","Unchained"]: continue
		for f in m.frames:
			var id = f.texture+str(f.region)
			var key = m.move+str(int(f.frame))
			if id in unique:
				cells[key]=cells[unique[id]]
				continue
			unique[id]=key
			var r = f.region
			pack(key,f.texture.get_basename(),Rect2i(r[0],r[1],r[2],r[3]))
	for item in [["Slave","Guard360",4,16],["Slave","FrontAirRecoil",5,25],["KKK","UnchainedDrag",5,20],["KKK","UnchainedGut",5,15],["KKK","Guard360",4,16]]:
		for j in item[3]:
			pack(item[0]+item[1]+str(j),item[0]+"/Trimmed/"+item[1],Rect2i(j%item[2]*768,j/item[2]*768,768,768))
	for id in ["kkk","slave"]:
		for n in 2:
			pack(id+str(n),"demo-moves/assets/"+id+"-specials/"+("burning-cross" if id=="kkk" else "unchained"),Rect2i(5,5+n*418,1244,405))
	pack("wood","demo-stages/assets/croce",Rect2i(0,0,896,1200))
	flush()
	var manifest = FileAccess.open(OUT+"cells.json",FileAccess.WRITE)
	manifest.store_string(JSON.stringify(cells))
	print("Baked ",cells.size()," poses on ",index," pages")
	quit()
