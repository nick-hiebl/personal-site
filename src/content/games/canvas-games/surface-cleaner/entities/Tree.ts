import { Vector } from '../../core/Vector'
import { spritesheet } from '../assets'
import { ChunkWorld } from '../chunks/ChunkWorld'
import type { IntCoord } from '../core/IntCoord'
import { Rect } from '../core/Rect'
import { drawItemAtCenter } from '../items/draw'
import type { Item, ItemType } from '../items/types'
import { Settings } from '../settings/Settings'
import { BUNDLE_SCALE } from '../world/constants'

import { nextEntityId } from './entity-id'
import type { Collectable } from './types'

type Update = {
	elapsedTime: number
}

type Fruit =
	| {
			ready: true
			assignment: number | undefined
	  }
	| {
			ready: false
			timeToRespawn: number
	  }

export class Tree implements Collectable {
	position: Vector
	id: number
	chunk: IntCoord
	fruits: Fruit[]

	constructor(position: Vector, chunk: IntCoord) {
		this.position = position
		this.id = nextEntityId()
		this.chunk = chunk
		this.fruits = new Array(3)
			.fill(null)
			.map(() => ({ ready: true, assignment: undefined }))
	}

	harvest(id: number): Item {
		const index = this.fruits.findIndex(
			(fruit) => fruit.ready && fruit.assignment === id,
		)

		if (index === -1) {
			throw Error('Non-requesting user harvested')
		}

		this.fruits[index] = {
			ready: false,
			timeToRespawn: TreeSettings.respawnTime,
		}

		return {
			type: 'fruit',
		}
	}

	update({ elapsedTime }: Update): void {
		this.fruits.forEach((fruit, index) => {
			if (!fruit.ready) {
				fruit.timeToRespawn -= elapsedTime
				if (fruit.timeToRespawn <= 0) {
					this.fruits[index] = { ready: true, assignment: undefined }
				}
			}
		})
	}

	itemsAvailable(
		_id: number,
		itemType: ItemType | '*',
		desiredCount: number,
	): number {
		if (itemType !== 'fruit' && itemType !== '*') {
			return 0
		}

		return Math.min(
			this.fruits.filter(
				(fruit) => fruit.ready && fruit.assignment === undefined,
			).length,
			desiredCount,
		)
	}

	stillAssigned(id: number): number {
		return this.fruits.filter(
			(fruit) => fruit.ready && fruit.assignment === id,
		).length
	}

	assignItems(id: number, itemType: ItemType, desiredCount: number): void {
		if (itemType !== 'fruit') {
			return
		}

		for (let i = 0; i < this.fruits.length && desiredCount > 0; i++) {
			const fruit = this.fruits[i]

			if (fruit.ready && fruit.assignment === undefined) {
				fruit.assignment = id
				desiredCount--
			}
		}
	}

	draw(ctx: CanvasRenderingContext2D) {
		ctx.drawImage(
			spritesheet,
			0,
			16,
			32,
			32,
			Math.round(this.position.x) - 16,
			Math.round(this.position.y) - 32,
			32,
			32,
		)

		for (let i = 0; i < this.fruits.length; i++) {
			if (!this.fruits[i].ready) {
				continue
			}

			const x = -10 + (24 * (i + 0.5)) / this.fruits.length

			drawItemAtCenter(
				ctx,
				this.position.add(new Vector(x, -23)),
				'fruit',
			)
		}
	}
}

export class TreeChunkWorld extends ChunkWorld<Vector[]> {
	constructor() {
		super(BUNDLE_SCALE * 3)
	}

	init(rect: Rect): void {
		super.init(rect, () => {
			const baseRect = new Rect(0, 0, this.scale, this.scale).inset(10)

			const first = baseRect.randomPoint()

			let second: Vector = first

			while (first.diff(second).magnitude() < 50) {
				second = baseRect.randomPoint()
			}

			return [first, second].map((p) => p.diff(baseRect.topLeft).round())
		})
	}
}

class TreeSettingsC extends Settings {
	respawnTime: number

	constructor() {
		super('Tree')
		this.respawnTime = 4_000
	}
}

export const TreeSettings = new TreeSettingsC()
