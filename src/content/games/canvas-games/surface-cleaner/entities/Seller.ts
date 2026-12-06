import { Vector } from '../../core/Vector'
import type { SurfaceCleanerGame } from '../game'
import { CELL_SIZE } from '../world/constants';

import { nextEntityId } from './entity-id';
import type { Buildable } from './types';

export const SELL_DISTANCE = 32

let TEXT_SIZE: { width: number; height: number } | null = null

export class Seller implements Buildable {
    id: number
    type: 'store' = 'store'
    private alive: boolean = true

    active: boolean

    constructor() {
        this.id = nextEntityId()
        this.active = false
    }

    update(elapsedTime: number, game: SurfaceCleanerGame) {
        // Nothing to do currently
    }

    delete(): void {
        this.alive = false
    }

    isAlive(): boolean {
        return this.alive
    }

    draw(ctx: CanvasRenderingContext2D) {
        ctx.fillStyle = 'red'
        ctx.beginPath()
        ctx.arc(
            CELL_SIZE / 2,
            CELL_SIZE / 2,
            SELL_DISTANCE / 2,
            0,
            2 * Math.PI
        )
        ctx.fill()

        ctx.fillStyle = 'black'
        ctx.font = '24px sans-serif'

        if (!TEXT_SIZE) {
            const measure = ctx.measureText('$')
            TEXT_SIZE = {
                width: measure.actualBoundingBoxRight - measure.actualBoundingBoxLeft,
                height: measure.actualBoundingBoxAscent - measure.actualBoundingBoxDescent,
            }
        }

        ctx.fillText('$', CELL_SIZE / 2 - TEXT_SIZE.width / 2, CELL_SIZE / 2+ TEXT_SIZE.height / 2)
    }
}
