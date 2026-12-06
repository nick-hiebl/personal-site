import { Vector } from '../../core/Vector'
import { IntCoord } from '../core/IntCoord'
import { Map2D } from '../core/Map2D'
import type { Rect } from '../core/Rect'

import { BUNDLE_SCALE } from './constants'
import { drawRailGridCell } from './rail-utils'
import type { RailState } from './types'

export class RailGrid {
    map: Map2D<RailState>
    scale: number = BUNDLE_SCALE

    constructor() {
        this.map = new Map2D()
    }

    placeStructureAt(position: Vector, structure: RailState): void {
        this.map.setCoord(this.getCoordinates(position), structure)
    }

    deleteStructureAt(position: Vector): void {
        this.map.deleteCoord(this.getCoordinates(position))
    }

    getStructureAt(position: Vector): RailState | undefined {
        return this.map.getCoord(this.getCoordinates(position))
    }

    draw(ctx: CanvasRenderingContext2D, screenRect: Rect, topLeft: Vector) {
        const scaledRect = screenRect.scale(1 / this.scale).floor()

        // Adding 0.5, 0.5 to center each drawing within its cell
        const overallOffset = topLeft.add(new Vector(0.5, 0.5).scale(-BUNDLE_SCALE))

        ctx.translate(...overallOffset.scale(-1).toXY())

        ctx.beginPath()
        ctx.strokeStyle = 'white'
        ctx.lineWidth = 3

        this.map.forAllInRect(scaledRect, (railState, x, y) => {
            const offset = new Vector(x, y).scale(BUNDLE_SCALE)
            ctx.translate(...offset.toXY())

            drawRailGridCell(ctx, railState)

            ctx.translate(...offset.scale(-1).toXY())
        })

        ctx.stroke()

        ctx.translate(...overallOffset.toXY())
    }

    private getCoordinates(position: Vector): IntCoord {
        const [x, y] = position.scale(1 / this.scale).toXY().map(Math.floor)

        return new IntCoord(x, y)
    }
}
