import { Vector } from '../../core/Vector'
import { IntCoord } from '../core/IntCoord'
import { Map2D } from '../core/Map2D'
import type { Rect } from '../core/Rect'
import { BUNDLE_SCALE, CELL_SIZE } from '../world/constants'

import type { Buildable } from './types'

type BuildableData<T = Buildable> = {
	global: IntCoord
	cell: IntCoord
	buildable: T
}

type RareStructureKey = 'store'

const RARE_STRUCTURES: RareStructureKey[] = ['store']

type RareMaps = Map<RareStructureKey, number[]>

export class BuildGridWorld {
	map: Map2D<Map2D<Buildable>>
	scale: number = BUNDLE_SCALE

	buildMap: Map<number, BuildableData>
	rareMaps: RareMaps

	constructor() {
		this.map = new Map2D()
		this.buildMap = new Map()

		this.rareMaps = new Map()
	}

	getStructureAt(position: Vector): Buildable | undefined {
		const { global, cell } = this.getCoordinates(position)

		if (!this.map.hasCoord(global)) {
			return
		}

		const grid = this.map.getCoord(global)!

		const entry = grid.getCoord(cell)

		return entry
	}

	placeStructureAt(position: Vector, buildable: Buildable, allowOverride?: boolean): void {
		const { global, cell } = this.getCoordinates(position)

		if (!this.map.hasCoord(global)) {
			this.map.setCoord(global, new Map2D())
		}

		const grid = this.map.getCoord(global)!

		if (grid.hasCoord(cell)) {
			if (!allowOverride) {
				throw Error('Overriding existing buildable at location')
			}

			this.buildMap.delete(grid.getCoord(cell)!.id)
		}

		grid.setCoord(cell, buildable)
		this.buildMap.set(buildable.id, { global, cell, buildable })

		if (RARE_STRUCTURES.includes(buildable.type as RareStructureKey)) {
			const type = buildable.type as RareStructureKey

			if (!this.rareMaps.has(type)) {
				this.rareMaps.set(type, [])
			}

			this.rareMaps.get(type)!.push(buildable.id)
		}
	}

	private getCoordinates(position: Vector): { global: IntCoord; cell: IntCoord } {
		const [x, y] = position.scale(1 / this.scale).toXY().map(Math.floor)

		const positionWithinBundle = position.diff(new Vector(x, y).scale(BUNDLE_SCALE))
		const [cellX, cellY] = positionWithinBundle.scale(1 / CELL_SIZE).toXY().map(Math.floor)

		return {
			global: new IntCoord(x, y),
			cell: new IntCoord(cellX, cellY),
		}
	}

	findStructures<T extends Buildable>(bounds: Rect, filter: (buildable: Buildable) => buildable is T, callback: (buildableData: BuildableData<T> & { pos: Vector }) => void): void
	findStructures(bounds: Rect, filter: (buildable: Buildable) => boolean, callback: (buildableData: BuildableData & { pos: Vector }) => void): void

	findStructures(bounds: Rect, filter: (buildable: Buildable) => boolean, callback: (buildableData: BuildableData & { pos: Vector }) => void): void {
		const scaledRect = bounds.scale(1 / this.scale).floor()

		this.map.forAllInRect(scaledRect, (chunk, bundleX, bundleY) => {
			chunk.forAll((buildable, cellX, cellY) => {
				if (!filter(buildable)) {
					return
				}

				const global = new IntCoord(bundleX, bundleY)
				const cell = new IntCoord(cellX, cellY)

				callback({
					buildable,
					global,
					cell,
					pos: global.scale(BUNDLE_SCALE)
						.add(cell.scale(CELL_SIZE).add(new Vector(0.5, 0.5).scale(CELL_SIZE))),
				})
			})
		})
	}

	getRareStructures<T extends Buildable>(key: RareStructureKey): (BuildableData<T> & { pos: Vector })[] {
		const allIds = this.rareMaps.get(key) ?? []

		return allIds.map((id) => {
			const buildable = this.buildMap.get(id)

			if (!buildable) {
				console.warn('ID in rareMap but not in buildMap')
				return
			}

			const pos = buildable.global.scale(BUNDLE_SCALE)
				.add(buildable.cell.scale(CELL_SIZE).add(new Vector(0.5, 0.5).scale(CELL_SIZE)))

			return {
				...(buildable as BuildableData<T>),
				pos,
			}
		}).filter(x => !!x)
	}
	
	draw(ctx: CanvasRenderingContext2D, screenRect: Rect, topLeft: Vector) {
		const scaledRect = screenRect.scale(1 / this.scale).floor()

		this.map.forAllInRect(scaledRect, (chunk, bundleX, bundleY) => {
			ctx.translate(bundleX * BUNDLE_SCALE, bundleY * BUNDLE_SCALE)

			chunk.forAll((structure, cellX, cellY) => {
				const pos = new Vector(cellX, cellY).scale(CELL_SIZE)
					.diff(topLeft)

				ctx.translate(pos.x, pos.y)

				structure.draw(ctx)

				ctx.translate(-pos.x, -pos.y)
			})

			ctx.translate(-bundleX * BUNDLE_SCALE, -bundleY * BUNDLE_SCALE)
		})
	}
}