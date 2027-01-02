extends RefCounted

const NORMAL_ROUTES = [[0,1],[2],[]]
const SUPER_NAMES = ["Inferno","JudgmentDay","BurningCross"]
const SUPER_ROUTES = {
	"Purification":[2,3], "Hellfire":[2,3], "PhantomKick":[2,3],
	"Inferno":[2], "JudgmentDay":[3]
}
const WINDOW = [6,7,9]
const JUGGLE_LIMIT = 2
const DAMAGE = [4,7,11]

const SPECIALS = ["Purification","Hellfire","SpectralMarch","PhantomKick"]
const LOW_PUNCH = "CrouchingMediumPunch"
const SWEEP_LAND = 31
const AIR_LAND = 25
const HEAVY_LAND = 36
const THROWS_ENABLED = true

static func special(motion,kick,bare):
	if kick or bare: return "SpectralMarch"
	return "Purification" if motion>0 else "Hellfire"
