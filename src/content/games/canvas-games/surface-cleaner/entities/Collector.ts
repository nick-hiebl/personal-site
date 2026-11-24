import type { Vector } from '../../core/Vector'
import type { IntCoord } from '../core/IntCoord'
import type { CommonUpdate } from '../game'
import { nextEntityId } from './entity-id'

export class Collector {
    position: Vector
    id: number
    chunk: IntCoord

    cycleTimer: number = 0

    constructor(position: Vector, chunk: IntCoord) {
        this.position = position
        this.id = nextEntityId()
        this.chunk = chunk
    }

    update({ elapsedTime, game }: CommonUpdate) {
        this.cycleTimer += elapsedTime
    }

    draw(ctx: CanvasRenderingContext2D, topLeft: Vector, chunkScale: number) {
        ctx.fillStyle = 'blue'
        
        const p = this.position.add(this.chunk.scale(chunkScale)).diff(topLeft).toXY()
        p[1] += 5 * Math.sin(this.cycleTimer / 400)
        ctx.fillRect(...p, 12, 12)
    }
}
