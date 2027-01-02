extends Node2D

const LINES = {
	"Nazy":["Attenti! Inizia il combattimento!","Osi metterti sulla mia strada?","Oggi imporrò l'ordine con la forza!"],
	"KKK":["È giunta l'ora del tuo giudizio.","Dovevi restare lontano.","Avanti. Fa' pace con la tua coscienza."],
	"Slave":["Ho smesso di scappare.","Ti ricordi queste catene?","Stavolta me ne vado libero."]
}
const COLORS = [Color("41faff"),Color("ff497e")]
var shutter = 0.
var title_font = preload("res://result_title.gd").make_font()

const CUES = {
	"Nazy":[],
	"KKK":[[6,"robe-hem",.32],[30,"robe-turn",.4]],
	"Slave":[[3,"chain-drag",.31],[26,"chain-tension",.51]]
}
var sim
var actor = -1
var elapsed = 0
var end_tick = 0
var streams = {}
var players = []
var line = 0
var muted = false

func setup(fight):
	z_index = 20
	sim = fight
	for i in 3:
		var player = AudioStreamPlayer.new()
		add_child(player)
		players.append(player)
	for id in CUES:
		for cue in CUES[id]:
			streams[cue[1]] = load("res://generated/"+cue[1]+".wav")
		for n in range(1,4):
			var key = "voice-%s-intro-%d" % [id.to_lower(),n]
			streams[key] = load("res://generated/"+key+".wav")

func start():
	stop()
	sim.reset()
	line = randi_range(1,3)
	begin_actor(0)

func begin_actor(index):
	actor = index
	elapsed = 0
	var f = sim.fighters[index]
	sim.change(f,"Intro")
	var voice = streams["voice-%s-intro-%d" % [f.id.to_lower(),line]]
	players[0].stream = voice
	end_tick = maxi(sim.clip(f).duration_ticks,ceili(voice.get_length()*60))+6

func stop():
	queue_redraw()
	for player in players: player.stop()
	if actor>=0:
		sim.change(sim.fighters[actor],"Idle")
	actor = -1

func step():
	queue_redraw()
	var f = sim.fighters[actor]
	var other = sim.fighters[1-actor]
	other.age = fposmod(other.age+1,sim.clip(other).duration_ticks)
	if elapsed==0 and not muted: players[0].play()
	if f.action=="Intro" and elapsed>=sim.clip(f).duration_ticks:
		sim.change(f,"Idle")
	if f.action=="Intro":
		f.age = elapsed
		var cues = CUES[f.id]
		for i in cues.size():
			var cue = cues[i]
			if not muted and elapsed==sim.clip(f).frames[cue[0]-1].at_tick:
				var player = players[i+1]
				player.stream = streams[cue[1]]
				player.volume_db = linear_to_db(cue[2])
				player.play()
	else:
		f.age = fposmod(f.age+1,sim.clip(f).duration_ticks)
	elapsed += 1
	if elapsed>=end_tick:
		if actor==0: begin_actor(1)
		else: stop()

func _process(_delta):
	var next=0.
	if sim and sim.match_rules and actor<0 and sim.match_winner<0:
		if sim.round_over!="":
			# Keep both halves of the wipe inside the non-playable interval.
			var left=sim.round_over_limit()-sim.round_over_ticks
			next=(1.-smoothstep(12.,36.,left))*smoothstep(0.,12.,left)
	if shutter!=next:
		shutter=next
		queue_redraw()

func draw_shutter(size):
	for i in 2:
		var side=2*i-1
		var x=size.x*(.5+side*.64*(1.-shutter))
		var a=Vector2(x+size.x*.12,0)
		var b=Vector2(x-size.x*.12,size.y)
		var shift=Vector2(side*size.x,0)
		draw_colored_polygon(PackedVector2Array([a,b,b+shift,a+shift]),Color("08071b"))
		for w in [42.,18.,5.]:
			draw_line(a,b,Color(COLORS[i],5./w),w*size.y/720.,true)
		draw_line(a+shift*.028,b+shift*.028,Color(COLORS[i],.6),2.,true)

func _draw():
	if shutter>0. and actor<0:
		draw_shutter(get_viewport_rect().size)
		return
	if actor<0 or not sim.match_rules: return
	var size=get_viewport_rect().size
	var u=minf(size.x/1280.,size.y/720.)
	var origin=size*.5-Vector2(640,360)*u
	draw_set_transform(origin,0,Vector2.ONE*u)
	var font=ThemeDB.fallback_font
	var tint=COLORS[actor]
	var id=sim.fighters[actor].id
	var x=225+830*actor
	preload("res://result_title.gd").fixed_title(self,title_font,id.to_upper(),origin+Vector2(x,603)*u,roundi(28*u),tint,true)
	draw_set_transform(origin,0,Vector2.ONE*u)
	var subtitle=LINES[id][line-1]
	draw_string_outline(font,Vector2(40,692),subtitle,HORIZONTAL_ALIGNMENT_CENTER,1200,27,5,Color("060519"))
	draw_string(font,Vector2(40,692),subtitle,HORIZONTAL_ALIGNMENT_CENTER,1200,27,Color.WHITE)
	if actor==0: draw_rect(Rect2(0,0,1280,720),Color(0,0,0,1.-smoothstep(0.,10.,elapsed)))
