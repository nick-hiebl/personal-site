import { Vector } from '../../core/Vector'
import type { RailOption } from '../BuildMenu'
import { BUNDLE_SCALE } from './constants'

import type { RailState } from './types'

export const rotateRail = (railState: RailState, counterClockwise?: boolean): RailState => {
    if (counterClockwise) {
        return {
            up: railState.right,
            right: railState.down,
            down: railState.left,
            left: railState.up,
            hub: railState.hub,
        }
    }
    return {
        up: railState.left,
        right: railState.up,
        down: railState.right,
        left: railState.down,
        hub: railState.hub,
    }
}

export const flipRail = (railState: RailState, mode: 'horizontal' | 'vertical'): RailState => {
    if (mode === 'horizontal') {
        return {
            up: railState.up,
            down: railState.down,
            left: railState.right,
            right: railState.left,
            hub: railState.hub,
        }
    } else {
	    return {
            up: railState.down,
            down: railState.up,
            left: railState.left,
            right: railState.right,
            hub: railState.hub,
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

    const countType = (value: string | undefined): number =>
        Object.values(railState)
            .filter((edge) => typeof edge !== 'boolean')
            .reduce((a, b) => a + toNum(b, value), 0)

	const edgeCount = 4 - countType(undefined)

    if (edgeCount === 1) {
        if (countType('out') === 1) {
            return 'export'
        } else {
            return 'import'
        }
    } if (edgeCount === 2) {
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

export const drawRailGridCell = (ctx: CanvasRenderingContext2D, railState: RailState): void => {
    const drawRailLine = (offset: Vector, direction: 'in' | 'out') => {
        ctx.moveTo(0, 0)
        ctx.lineTo(offset.x, offset.y)

        const mid = offset.scale(direction === 'in' ? 0.48 : 0.52)
        const side1 = mid
            .add(offset.perpendicular().scale(0.1))
            .add(offset.scale(direction === 'in' ? 0.1 : -0.1))
        const side2 = mid
            .add(offset.perpendicular().scale(-0.1))
            .add(offset.scale(direction === 'in' ? 0.1 : -0.1))
        ctx.moveTo(side1.x, side1.y)
        ctx.lineTo(mid.x, mid.y)
        ctx.lineTo(side2.x, side2.y)
    }

    if (railState.up) {
        drawRailLine(new Vector(0, -BUNDLE_SCALE / 2), railState.up)
    }
    if (railState.down) {
        drawRailLine(new Vector(0, BUNDLE_SCALE / 2), railState.down)
    }
    if (railState.left) {
        drawRailLine(new Vector(-BUNDLE_SCALE / 2, 0), railState.left)
    }
    if (railState.right) {
        drawRailLine(new Vector(BUNDLE_SCALE / 2, 0), railState.right)
    }
}
