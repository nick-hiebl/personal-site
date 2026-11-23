import type { RailOption } from '../BuildMenu'
import type { RailState } from './types'

export const rotateRail = (railState: RailState, counterClockwise?: boolean): RailState => {
	if (counterClockwise) {
		return {
			up: railState.right,
			right: railState.down,
			down: railState.left,
			left: railState.up,
		}
	}
	return {
		up: railState.left,
		right: railState.up,
		down: railState.right,
		left: railState.down,
	}
}

export const flipRail = (railState: RailState, mode: 'horizontal' | 'vertical'): RailState => {
	if (mode === 'horizontal') {
		return {
			up: railState.up,
			down: railState.down,
			left: railState.right,
			right: railState.left,
		}
	} else {
		return {
			up: railState.down,
			down: railState.up,
			left: railState.left,
			right: railState.right,
		}
	}
}

export const railToShopType = (railState: RailState): RailOption => {
	if (railState.down === undefined && railState.up === undefined) {
		return 'line'
	} else if (railState.left === undefined && railState.right === undefined) {
		return 'line'
	}

	const toNum = (v: string | undefined, value: string | undefined): 0 | 1 => v === value ? 0 : 1

	const countType = (value: string | undefined): number => Object.values(railState).reduce((a, b) => a + toNum(b, value), 0)

	const edgeCount = 4 - countType(undefined)

	if (edgeCount === 2) {
		return 'bend'
	} else if (edgeCount === 3) {
		if (countType('in') === 2) {
			return 'merge'
		} else {
			return 'split'
		}
	} else {
		const inCount = countType('in')

		if (inCount === 1) {
			return 'split-3'
		} else if (inCount === 2) {
			return 'cross'
		} else {
			return 'merge-3'
		}
	}
}
