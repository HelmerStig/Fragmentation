extends RefCounted

# Prime only the input history so frame and audio tests keep their exact starting tick.
static func super_input(sim,side,chord):
	var f=sim.fighters[side]
	var sequence=sim.super_sequence(f.face,chord)
	for i in 2: sim.read_command(f,sequence[i])
	return sequence[2]
