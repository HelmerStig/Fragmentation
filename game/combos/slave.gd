extends RefCounted

const NORMAL_ROUTES = [[0,1],[2],[]]
const SUPER_NAMES = ["IronBarrage","Tempest","Unchained"]
const SUPER_ROUTES = {
	"ChainUppercut":[2,3], "IronCyclone":[2,3], "GroundBreaker":[3],
	"IronBarrage":[2], "Tempest":[3]
}
const WINDOW = [6,8,9]
const JUGGLE_LIMIT = 2
const DAMAGE = [4,7,11]

const SPECIALS = ["ChainHook","ChainUppercut","IronCyclone","GroundBreaker"]
const LOW_PUNCH = "CrouchingHeavyPunch"
const SWEEP_LAND = 26
const AIR_LAND = 27
const HEAVY_LAND = 31
const THROWS_ENABLED = true

static func special(motion,kick,_bare):
	if kick: return "GroundBreaker"
	return "IronCyclone" if motion<0 else "ChainHook"
