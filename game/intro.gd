extends Node

const CUES = {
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
	for player in players: player.stop()
	if actor>=0:
		sim.change(sim.fighters[actor],"Idle")
	actor = -1

func step():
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
