extends Control

const Store = preload("res://capsules.gd")
const COLORS = [Color("56e0ce"),Color("ff865f")]
var store = Store.new()
var moves = []
var clip
var frame = 0
var mode = 0
var selected = 0
var playing = false
var clock = 0.0
var undo = []
var dirty = false
var image_path = ""
var sheet
var sprite
var origin = Vector2.ZERO
var zoom = 1.0
var mirrored = false
var drag = -1
var anchor
var original
var panel
var character
var animation
var timeline
var info
var parts
var values = []
var play_button
var status
var dialog
var updating = false

func row():
	var box = HBoxContainer.new()
	panel.add_child(box)
	return box

func btn(parent,title,cb):
	var b = Button.new()
	b.text = title
	b.focus_mode = Control.FOCUS_NONE
	b.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	b.pressed.connect(cb)
	parent.add_child(b)
	return b

func menu(items,cb):
	var b = OptionButton.new()
	for item in items:
		b.add_item(item)
	b.item_selected.connect(cb)
	panel.add_child(b)
	return b

func label_for(text_value):
	var l = Label.new()
	l.text = text_value
	panel.add_child(l)
	return l

func _ready():
	moves = JSON.parse_string(FileAccess.get_file_as_string("res://generated/moves.json")).moves
	panel = VBoxContainer.new()
	panel.position = Vector2(868,18)
	panel.custom_minimum_size.x = 390
	panel.add_theme_constant_override("separation",7)
	add_child(panel)
	label_for("FRAGMENTATION   /   COLLISIONI").add_theme_color_override("font_color",COLORS[1])
	character = menu(preload("res://fight.gd").RULES.keys(),refresh_moves)
	animation = menu([],select_move)
	menu(["Hurtbox   /   vulnerabilità","Hitbox   /   attacco"],select_mode)
	info = label_for("")
	timeline = HSlider.new()
	timeline.step = 1
	timeline.value_changed.connect(func(v): step_to(int(v)))
	panel.add_child(timeline)
	var r = row()
	btn(r,"◀",func(): step_to(frame-1))
	play_button = btn(r,"Riproduci",toggle)
	btn(r,"▶",func(): step_to(frame+1))
	btn(r,"Specchia",func(): mirrored = not mirrored; layout_sprite())
	parts = menu([],func(i): selected=i; refresh_values())
	label_for("Estremi della capsula e raggio  /  px")
	for names in [["X1","Y1"],["X2","Y2"],["R"]]:
		r = row()
		for title in names:
			var l = Label.new()
			l.text = title
			r.add_child(l)
			var box = SpinBox.new()
			box.min_value = 1 if title=="R" else -1024
			box.max_value = 512 if title=="R" else 1536
			box.size_flags_horizontal = SIZE_EXPAND_FILL
			box.value_changed.connect(edit_value.bind(values.size()))
			values.append(box)
			r.add_child(box)
	r = row()
	btn(r,"Aggiungi",add_part)
	btn(r,"Elimina",remove_part)
	btn(r,"Annulla",undo_edit)
	btn(panel,"Applica a tutta la mossa",apply_all)
	btn(panel,"Ripristina fotogramma",restore)
	btn(panel,"Salva e copia al successivo",copy_next)
	btn(panel,"Salva modifiche",save)
	status = label_for("")
	status.add_theme_color_override("font_color",COLORS[0])
	btn(panel,"F7   /   Torna allo stage",close_editor)
	dialog = ConfirmationDialog.new()
	dialog.dialog_text = "Uscire senza salvare le modifiche?"
	dialog.ok_button_text = "Scarta modifiche"
	dialog.confirmed.connect(leave)
	add_child(dialog)
	refresh_moves(0)
	if store.invalid:
		status.text = "JSON non valido. Salvataggio bloccato."

func refresh_moves(_i):
	animation.clear()
	for i in moves.size():
		if moves[i].character==character.text:
			animation.add_item(moves[i].move,i)
	animation.select(0)
	select_move(0)

func select_move(i):
	animation.select(i)
	clip = moves[animation.get_item_id(i)]
	timeline.max_value = clip.frames.size()-1
	step_to(0)

func select_mode(i):
	mode=i
	selected=0
	refresh_parts()

func current():
	return clip.frames[frame]

func items():
	return store.list(mode,clip,current())

func layout_sprite():
	var width = current().region[2]*512.0/current().region[3]
	var scale_factor = minf(1.13,790.0/width)
	zoom = scale_factor
	origin = Vector2(424-width*zoom/2,355-256*zoom)
	if mirrored:
		origin.x += width*zoom
	queue_redraw()

func step_to(index,stop=true):
	if stop:
		playing=false
		play_button.text="Riproduci"
	frame = posmod(index,clip.frames.size())
	timeline.set_value_no_signal(frame)
	var f = current()
	var path = f.get("texture",clip.texture)
	if path != image_path:
		image_path=path
		var root = ProjectSettings.globalize_path("res://").get_base_dir()
		var src = root.path_join("../"+path).simplify_path()
		sheet = Image.load_from_file(src) if FileAccess.file_exists(src) else null
	var r = f.region
	sprite=null
	if sheet:
		sprite=ImageTexture.create_from_image(sheet.get_region(Rect2i(r[0],r[1],r[2],r[3])))
	info.text = "Frame %d   ·   %d/%d   ·   %s" % [f.frame,frame+1,clip.frames.size(),str(f.phase if f.phase else "—")]
	layout_sprite()
	refresh_parts()

func refresh_parts():
	var list = items()
	parts.clear()
	for item in list:
		parts.add_item(item.id)
	selected=clampi(selected,0,maxi(0,list.size()-1))
	parts.disabled=list.is_empty()
	if parts.disabled:
		parts.add_item("Nessuna capsula")
	parts.select(selected)
	refresh_values()

func refresh_values():
	var list=items()
	updating=true
	for i in values.size():
		values[i].editable=not list.is_empty()
		values[i].value=0 if list.is_empty() else list[selected].capsule[i]
	updating=false
	queue_redraw()

func remember():
	playing=false
	play_button.text="Riproduci"
	undo.append([store.data.duplicate(true),character.selected,animation.selected,frame,mode,selected])
	if undo.size()>30:
		undo.pop_front()
	dirty=true
	status.text="Modifiche da salvare"

func write(list):
	store.data[mode][Store.key(clip,current())]=list.duplicate(true)
	refresh_parts()

func edit_value(v,i):
	if updating or items().is_empty(): return
	remember()
	var list=items()
	list[selected].capsule[i]=roundi(v)
	write(list)

func add_part():
	remember()
	var list=items()
	selected=list.size()
	var id=selected
	while list.any(func(p): return p.id=="extra_"+str(id)):
		id+=1
	list.append({"id":"extra_"+str(id),"capsule":[300,200,370,200,25]})
	write(list)

func remove_part():
	var list=items()
	if list.is_empty(): return
	remember()
	list.remove_at(selected)
	write(list)

func restore():
	remember()
	store.data[mode].erase(Store.key(clip,current()))
	refresh_parts()

func undo_edit():
	if undo.is_empty(): return
	var snapshot=undo.pop_back()
	store.data=snapshot[0]
	character.select(snapshot[1])
	refresh_moves(snapshot[1])
	animation.select(snapshot[2])
	select_move(snapshot[2])
	mode=snapshot[4]
	panel.get_child(3).select(mode)
	selected=snapshot[5]
	step_to(snapshot[3])
	dirty=true
	status.text="Modifica annullata · da salvare"

func apply_all():
	remember()
	var list=items()
	for f in clip.frames:
		store.data[mode][Store.key(clip,f)]=list.duplicate(true)
	refresh_parts()

func save():
	if not store.save():
		status.text="Errore di salvataggio"
		return
	dirty=false
	status.text="Salvato in data_overrides"

func copy_next():
	if frame+1<clip.frames.size():
		remember()
		var list=items()
		step_to(frame+1)
		write(list)
	save()

func toggle():
	playing=not playing
	clock=current().at_tick
	play_button.text="Pausa" if playing else "Riproduci"

func _process(delta):
	if not playing: return
	clock=fposmod(clock+delta*60,clip.duration_ticks)
	var i=0
	while i+1<clip.frames.size() and clip.frames[i+1].at_tick<=clock:
		i+=1
	if i!=frame: step_to(i,false)

func leave():
	var menu = get_node("/root/ToolsMenu")
	menu.open_scene(get_tree().root.get_meta("stage_path",menu.NIGHT))

func close_editor():
	if dirty: dialog.popup_centered()
	else: leave()

func cell(p):
	var v=(p-origin)/zoom
	if mirrored: v.x=-v.x
	return v

func handles(c):
	var a=Vector2(c[0],c[1])
	var b=Vector2(c[2],c[3])
	var normal=(b-a).normalized().orthogonal() if a!=b else Vector2.UP
	return [a,b,(a+b)*.5+normal*c[4]]

func _input(e):
	if dialog.visible: return
	if e is InputEventKey and e.pressed:
		if e.ctrl_pressed and e.keycode==KEY_S: save()
		elif e.ctrl_pressed and e.keycode==KEY_Z: undo_edit()
		elif get_viewport().gui_get_focus_owner() is LineEdit: return
		elif e.keycode==KEY_DELETE: remove_part()
		elif e.keycode==KEY_LEFT: step_to(frame-1)
		elif e.keycode==KEY_RIGHT: step_to(frame+1)
		elif e.keycode==KEY_SPACE: toggle()
		else: return
		get_viewport().set_input_as_handled()
	if e is InputEventMouseButton and e.button_index==MOUSE_BUTTON_LEFT:
		drag=-1
		if not e.pressed or e.position.x>848: return
		get_viewport().gui_release_focus()
		anchor=cell(e.position)
		var list=items()
		var order=range(list.size())
		if order.is_empty(): return
		order.erase(selected)
		order.push_front(selected)
		for i in order:
			var c=list[i].capsule
			var h=handles(c)
			for j in 3:
				if anchor.distance_to(h[j])<11:
					drag=j
					break
			if drag<0 and anchor.distance_to(Geometry2D.get_closest_point_to_segment(anchor,h[0],h[1]))<=c[4]:
				drag=3
			if drag>=0:
				selected=i
				original=c.duplicate()
				remember()
				refresh_parts()
				break
	if e is InputEventMouseMotion and drag>=0:
		var list=items()
		var p=cell(e.position)
		var c=original.duplicate()
		if drag<2:
			c[drag*2]=roundi(p.x)
			c[drag*2+1]=roundi(p.y)
		elif drag==2:
			var h=handles(c)
			c[4]=clampi(roundi(p.distance_to(Geometry2D.get_closest_point_to_segment(p,h[0],h[1]))),1,512)
		else:
			for i in 4:
				c[i]+=roundi((p-anchor)[i%2])
		list[selected].capsule=c
		store.data[mode][Store.key(clip,current())]=list
		refresh_values()

func _draw():
	draw_rect(Rect2(0,0,1280,720),Color("101217"))
	draw_rect(Rect2(848,0,432,720),Color("1a1e25"))
	var font=ThemeDB.fallback_font
	draw_string(font,Vector2(32,38),clip.character.to_upper()+"    /    "+clip.move,HORIZONTAL_ALIGNMENT_LEFT,780,21)
	draw_string(font,Vector2(32,693),"← →  Frame     Spazio  Play     Ctrl+Z  Annulla     Ctrl+S  Salva     Cerchio giallo  Raggio",HORIZONTAL_ALIGNMENT_LEFT,800,15)
	draw_set_transform(origin,0,Vector2(-zoom if mirrored else zoom,zoom))
	var width=current().region[2]*512.0/current().region[3]
	for i in range(0,int(width)+1,32):
		draw_line(Vector2(i,0),Vector2(i,512),Color("262d36"))
	for j in range(0,513,32):
		draw_line(Vector2(0,j),Vector2(width,j),Color("262d36"))
	draw_line(Vector2(0,412),Vector2(width,412),Color("777f8a"))
	if sprite:
		draw_texture_rect(sprite,Rect2(0,0,width,512),false)
	else:
		draw_string(font,Vector2(100,256),"Atlante non disponibile")
	for layer in [1-mode,mode]:
		var list=store.list(layer,clip,current())
		for i in list.size():
			var c=list[i].capsule
			var h=handles(c)
			var color=COLORS[layer]
			var active=layer==mode and i==selected
			var points=PackedVector2Array()
			for j in 40:
				var v=Vector2.RIGHT.rotated(TAU*j/40)
				points.append((h[0] if v.dot(h[0]-h[1])>=0 else h[1])+v*c[4])
			draw_colored_polygon(points,Color(color,.24 if active else .08))
			points.append(points[0])
			draw_polyline(points,Color(color,1.0 if layer==mode else .4),2,true)
			if active:
				draw_line(h[0],h[1],color,2)
				for j in 3:
					draw_circle(h[j],7,Color.BLACK)
					draw_circle(h[j],5,Color.GOLD if j==2 else Color.WHITE)
	draw_set_transform(Vector2.ZERO)
