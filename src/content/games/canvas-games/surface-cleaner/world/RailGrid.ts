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

    drawRailGridCell(ctx: CanvasRenderingContext2D, topLeft: Vector, bundle: IntCoord, railState: RailState): void {
        const center = bundle.scale(BUNDLE_SCALE).add(new Vector(0.5, 0.5).scale(BUNDLE_SCALE))

        ctx.save()
        ctx.translate(...center.diff(topLeft).scale(1).toXY())

        ctx.beginPath()
        ctx.strokeStyle = 'blue'
        ctx.lineWidth = 3

        drawRailGridCell(ctx, railState)

        ctx.stroke()

        if (railState.hub) {
            ctx.beginPath()
            ctx.fillStyle = 'blue'

            ctx.moveTo(0, 0)
            ctx.arc(0, 0, 10, 0, 2 * Math.PI)

            ctx.fill()
        }

        ctx.restore()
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

        ctx.beginPath()
        ctx.fillStyle = 'white'

        this.map.forAllInRect(scaledRect, (railState, x, y) => {
            if (!railState.hub) {
                return
            }

            const offset = new Vector(x, y).scale(BUNDLE_SCALE)
            ctx.translate(...offset.toXY())

            ctx.moveTo(0, 0)
            ctx.arc(0, 0, 10, 0, 2 * Math.PI)

            ctx.translate(...offset.scale(-1).toXY())
        })

        ctx.fill()

        ctx.translate(...overallOffset.toXY())
    }

    drawForMap(ctx: CanvasRenderingContext2D, mapShift: Vector, zoom: number, screenRect: Rect): void {
        const rect = screenRect.scale(1 / this.scale).floor()

        ctx.save()

        ctx.translate(...mapShift.toXY())
        ctx.scale(zoom, zoom)

        ctx.beginPath()
        ctx.strokeStyle = 'white'
        ctx.lineWidth = 0.06
        this.map.forAllInRect(rect, (railState, bundleX, bundleY) => {
            const pos = new Vector(bundleX + 0.5, bundleY + 0.5)

            if (railState.up) {
                ctx.moveTo(...pos.toXY())
                ctx.lineTo(...pos.add(new Vector(0, -0.5)).toXY())
            }
            if (railState.down) {
                ctx.moveTo(...pos.toXY())
                ctx.lineTo(...pos.add(new Vector(0, 0.5)).toXY())
            }
            if (railState.left) {
                ctx.moveTo(...pos.toXY())
                ctx.lineTo(...pos.add(new Vector(-0.5, 0)).toXY())
            }
            if (railState.right) {
                ctx.moveTo(...pos.toXY())
                ctx.lineTo(...pos.add(new Vector(0.5, 0)).toXY())
            }
        })
        ctx.stroke()

        ctx.beginPath()
        ctx.fillStyle = 'white'
        this.map.forAllInRect(rect, (railState, bundleX, bundleY) => {
            if (railState.hub) {
                const pos = new Vector(bundleX + 0.5, bundleY + 0.5)
                ctx.moveTo(...pos.toXY())
                ctx.arc(...pos.toXY(), 0.1, 0, 2 * Math.PI)
            }
        })
        ctx.fill()

        ctx.restore()
    }

    private getCoordinates(position: Vector): IntCoord {
        const [x, y] = position.scale(1 / this.scale).toXY().map(Math.floor)

        return new IntCoord(x, y)
    }
}
