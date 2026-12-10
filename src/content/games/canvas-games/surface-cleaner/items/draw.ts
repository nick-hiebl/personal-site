import type { Vector } from '../../core/Vector'
import { spritesheet } from '../assets'

import type { ItemType } from './types'

const ITEM_TYPE_POSITION: Record<ItemType, [number, number, number, number]> = {
	flower: [0, 48, 8, 8],
	fruit: [8, 48, 8, 8],
}

export const drawItemAtCenter = (
	ctx: CanvasRenderingContext2D,
	position: Vector,
	itemType: ItemType,
) => {
	ctx.drawImage(
		spritesheet,
		...ITEM_TYPE_POSITION[itemType],
		Math.round(position.x - 4),
		Math.round(position.y - 4),
		8,
		8,
	)
}
