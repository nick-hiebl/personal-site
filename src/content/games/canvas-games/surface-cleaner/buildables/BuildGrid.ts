import { Vector } from '../../core/Vector'
import { IntCoord } from '../core/IntCoord'
import { Map2D } from '../core/Map2D'
import type { Rect } from '../core/Rect'
import type { SurfaceCleanerGame } from '../game'
import { BUNDLE_SCALE, BUNDLE_SIZE, CELL_SIZE } from '../world/constants'
import { STATION_CELLS } from './ExportStation'

import { isDroppable, type Buildable, type BuildableStructure } from './types'

type BuildableData<T = Buildable> = {
	global: IntCoord
	cell: IntCoord
	otherCells?: IntCoord[]
	buildable: T
}

type RareStructureKey = 'store'

const RARE_STRUCTURES: RareStructureKey[] = ['store']

const RARE_STRUCTURES_SET = new Set(RARE_STRUCTURES)

type RareMaps = Map<RareStructureKey, Set<number>>

const isRareStructure = (type: Buildable['type']): type is RareStructureKey => {
	return RARE_STRUCTURES_SET.has(type as RareStructureKey)
}

export class BuildGridWorld {
	map: Map2D<Map2D<Buildable>>
	scale: number = BUNDLE_SCALE

	private buildMap: Map<number, BuildableData>
	private rareMaps: RareMaps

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

	canPlaceStructureAt(
		position: Vector,
		structureType: BuildableStructure,
	): boolean {
		const { global } = this.getCoordinates(position)

		if (structureType === 'export-station') {
			const grid = this.map.getCoord(global)

			if (!grid) {
				return true
			}

			for (const coord of STATION_CELLS) {
				if (grid.getCoord(coord)) {
					return false
				}
			}

			return true
		}

		return !this.getStructureAt(position)
	}

	placeStructureAt(
		position: Vector,
		buildable: Buildable,
		allowOverride?: boolean,
	): void {
		const { global, cell } = this.getCoordinates(position)

		// Redundant IF, but I don't want to deal with overriding builds right now
		if (!allowOverride || true) {
			if (!this.canPlaceStructureAt(position, buildable.type)) {
				throw Error('Overriding existing buildable at location')
			}
		}

		const cells =
			buildable.type === 'export-station' ? STATION_CELLS : [cell]

		if (!this.map.hasCoord(global)) {
			this.map.setCoord(global, new Map2D())
		}

		const grid = this.map.getCoord(global)!

		for (const individualCell of cells) {
			grid.setCoord(individualCell, buildable)
		}
		this.buildMap.set(buildable.id, {
			global,
			cell,
			buildable,
			otherCells: cells.length > 0 ? cells : undefined,
		})

		if (isRareStructure(buildable.type)) {
			const type = buildable.type

			if (!this.rareMaps.has(type)) {
				this.rareMaps.set(type, new Set())
			}

			this.rareMaps.get(type)!.add(buildable.id)
		}
	}

	deleteStructureAt(position: Vector): Buildable | undefined {
		const { global, cell } = this.getCoordinates(position)

		if (!this.map.hasCoord(global)) {
			return
		}

		const grid = this.map.getCoord(global)!

		if (grid.hasCoord(cell)) {
			const entity = grid.getCoord(cell)

			if (!entity) {
				throw Error('Inexplicably, entity does not exist!')
			}

			const mapEntry = this.buildMap.get(entity.id)

			grid.deleteCoord(cell)

			mapEntry?.otherCells?.forEach((otherCell) =>
				grid.deleteCoord(otherCell),
			)

			if (grid.isEmpty()) {
				this.map.deleteCoord(global)
			}

			entity.delete()
			this.buildMap.delete(entity.id)

			if (isRareStructure(entity.type)) {
				const currentList = this.rareMaps.get(entity.type)!

				currentList.delete(entity.id)
			}

			return entity
		}

		return
	}

	private getCoordinates(position: Vector): {
		global: IntCoord
		cell: IntCoord
	} {
		const [x, y] = position
			.scale(1 / this.scale)
			.toXY()
			.map(Math.floor)

		const positionWithinBundle = position.diff(
			new Vector(x, y).scale(BUNDLE_SCALE),
		)
		const [cellX, cellY] = positionWithinBundle
			.scale(1 / CELL_SIZE)
			.toXY()
			.map(Math.floor)

		return {
			global: new IntCoord(x, y),
			cell: new IntCoord(cellX, cellY),
		}
	}

	findStructures<T extends Buildable>(
		bounds: Rect,
		filter: (buildable: Buildable) => buildable is T,
		callback: (buildableData: BuildableData<T> & { pos: Vector }) => void,
	): void
	findStructures(
		bounds: Rect,
		filter: (buildable: Buildable) => boolean,
		callback: (buildableData: BuildableData & { pos: Vector }) => void,
	): void

	findStructures(
		bounds: Rect,
		filter: (buildable: Buildable) => boolean,
		callback: (buildableData: BuildableData & { pos: Vector }) => void,
	): void {
		const scaledRect = bounds.scale(1 / this.scale).floor()

		this.map.forAllInRect(scaledRect, (chunk, bundleX, bundleY) => {
			const seen = new Set()

			chunk.forAll((buildable, cellX, cellY) => {
				if (!filter(buildable) || seen.has(buildable)) {
					return
				}

				seen.add(buildable)

				const global = new IntCoord(bundleX, bundleY)
				const cell = new IntCoord(cellX, cellY)

				const dropOffset =
					isDroppable(buildable) && buildable.getDropOffset
						? buildable.getDropOffset()
						: new Vector(0.5, 0.5).scale(CELL_SIZE)

				callback({
					buildable,
					global,
					cell,
					pos: global
						.scale(BUNDLE_SCALE)
						.add(cell.scale(CELL_SIZE).add(dropOffset)),
				})
			})
		})
	}

	getRareStructures<T extends Buildable>(
		key: RareStructureKey,
	): IteratorObject<BuildableData<T> & { pos: Vector }> {
		const allIds = this.rareMaps.get(key) ?? new Set()

		return allIds
			.values()
			.map((id) => {
				const buildable = this.buildMap.get(id)

				if (!buildable) {
					console.warn('ID in rareMap but not in buildMap')
					return
				}

				const pos = buildable.global
					.scale(BUNDLE_SCALE)
					.add(
						buildable.cell
							.scale(CELL_SIZE)
							.add(new Vector(0.5, 0.5).scale(CELL_SIZE)),
					)

				return {
					...(buildable as BuildableData<T>),
					pos,
				}
			})
			.filter((x) => !!x)
	}

	draw(
		ctx: CanvasRenderingContext2D,
		screenRect: Rect,
		topLeft: Vector,
	): void {
		const scaledRect = screenRect.scale(1 / this.scale).floor()

		this.map.forAllInRect(scaledRect, (chunk, bundleX, bundleY) => {
			ctx.translate(bundleX * BUNDLE_SCALE, bundleY * BUNDLE_SCALE)

			const drawnSet = new Set()

			chunk.forAll((structure, cellX, cellY) => {
				if (drawnSet.has(structure.id)) {
					return
				}

				drawnSet.add(structure.id)

				const pos = new Vector(cellX, cellY)
					.scale(CELL_SIZE)
					.diff(topLeft)

				ctx.translate(pos.x, pos.y)

				structure.draw(ctx)

				ctx.translate(-pos.x, -pos.y)
			})

			ctx.translate(-bundleX * BUNDLE_SCALE, -bundleY * BUNDLE_SCALE)
		})
	}

	drawAllEntities(
		ctx: CanvasRenderingContext2D,
		mapShift: Vector,
		zoom: number,
		screenRect: Rect,
		filter: (e: Buildable) => boolean,
		color: string,
	): void {
		ctx.beginPath()
		ctx.fillStyle = color
		this.map.forAllInRect(screenRect, (chunk, bundleX, bundleY) => {
			chunk.forAll((entity, cellX, cellY) => {
				if (!filter(entity)) {
					return
				}

				const pos = new Vector(bundleX, bundleY)
					.scale(BUNDLE_SCALE)
					.add(new Vector(cellX, cellY).scale(CELL_SIZE))
					.scale(zoom / BUNDLE_SCALE)
					.add(mapShift)

				const radius = zoom / BUNDLE_SIZE / 2

				ctx.moveTo(...pos.toXY())
				ctx.ellipse(...pos.toXY(), radius, radius, 0, 0, 2 * Math.PI)
			})
		})
		ctx.fill()
	}

	drawForMap(
		ctx: CanvasRenderingContext2D,
		mapShift: Vector,
		zoom: number,
		screenRect: Rect,
	): void {
		const rect = screenRect.scale(1 / this.scale).floor()
		this.drawAllEntities(
			ctx,
			mapShift,
			zoom,
			rect,
			(e) => e.type === 'silo',
			'purple',
		)
		this.drawAllEntities(
			ctx,
			mapShift,
			zoom,
			rect,
			(e) => e.type === 'store',
			'red',
		)
	}

	update(args: { elapsedTime: number; game: SurfaceCleanerGame }): void {
		this.buildMap.values().forEach(({ buildable }) => {
			buildable.update(args)
		})
	}
}
