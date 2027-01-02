extends RefCounted

# Internal roster. Enable techniques only when their combat handlers exist.
const NORMAL_ROUTES = [[0,1],[2],[]]
const SUPER_NAMES = []
const SUPER_ROUTES = {}
const WINDOW = [6,7,9]
const JUGGLE_LIMIT = 2
const DAMAGE = [4,7,11]

const SPECIALS = [
	"FinalWarning","FinalWarningMedium","FinalWarningHeavy",
	"ToxicCurtain","ToxicCurtainMedium","ToxicCurtainHeavy",
	"HellsBreath","HellsBreathMedium","HellsBreathHeavy"
]
const ANGLES = [35,55,75]
const MUZZLES = [Vector2(699,98),Vector2(666,64),Vector2(658,76)]
const PIVOT = Vector2(410,407)
const TILT = [0,18,39]

static func tilt(f,track):
	var aim = clampf(minf((f.age-track.impact_tick+8.)/5.,(track.hits.back().at_tick+10.-f.age)/6.),0.,1.)
	return -deg_to_rad(TILT[f.power])*aim

static func muzzle(f,track):
	return PIVOT+(MUZZLES[f.power]-PIVOT).rotated(tilt(f,track))
const CLOUD_SIZE = [.65,.92,1.22]
const HAND = [Vector2(356,84),Vector2(332,73),Vector2(298,68),Vector2(281,68),Vector2(277,69),Vector2(325,73),Vector2(520,130)]
const LOW_PUNCH = ""
const SWEEP_LAND = 34
const AIR_LAND = 32
const HEAVY_LAND = 46
const THROWS_ENABLED = true

static func special(motion,kick,bare):
	if kick or bare: return ""
	return {1:"FinalWarning",-1:"ToxicCurtain",2:"HellsBreath"}.get(motion,"")

static func contact(sim,i,track):
	var f = sim.fighters[i]
	var v = sim.fighters[1-i]
	var distance = (v.x-f.x)*f.face
	if distance<0: return
	var p = f.power
	for index in track.hits.size():
		if f.age!=track.hits[index].at_tick: continue
		var last = index==track.hits.size()-1
		var height = 297.
		var jet = f.action.begins_with("HellsBreath")
		if jet:
			# Include the rising barrel at close range and the angled plume above it.
			var angle = deg_to_rad(ANGLES[p])
			var reach = (muzzle(f,track).x-384)*sim.FX_UNIT
			var rise = maxf(0.,distance-reach-80.)*tan(angle)
			if distance>210 and (distance>reach+330*cos(angle)+80 or v.y+370<285+rise): return
			height = clampf(320+rise,v.y+90,v.y+320)
		elif f.action.begins_with("ToxicCurtain"):
			if absf(distance-300)>80+145*CLOUD_SIZE[p] or v.y>165*CLOUD_SIZE[p]: return
			height = v.y+110
		elif distance>1024 or v.y>235: return
		if not sim.special_contact(i,f.action,Vector2(v.x,-height),f.face): return
		var hit = sim.impacts.back()
		hit.strength = 0 if jet or not last else p
		hit.launch = jet and last and not hit.blocked
		hit.anti_air = jet and v.y>0
		hit.reaction = track.on_hit
		if not last:
			hit.next_hit = int(track.hits[index+1].at_tick-f.age)
			hit.sustain = jet
		f.connected = true
		return
