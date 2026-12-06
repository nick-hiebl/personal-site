import { lerp } from '../../core/animation'
import type { SurfaceCleanerGame } from '../game'
import type { Item, ItemType } from '../items/types'
import { SiloSettings } from '../settings/SiloSettings'
import { CELL_SIZE } from '../world/constants'

import { nextEntityId } from './entity-id'
import type { Buildable, Droppable } from './types'

const ACTIVITY_RADIUS = 40

export class Silo implements Buildable, Droppable {
    store: number

    id: number
    type: 'silo' = 'silo'
    payloadTime: number
    storeBeforePayload: number
    private alive: boolean = true

    constructor() {
        this.store = 0

        this.id = nextEntityId()

        this.payloadTime = 0
        this.storeBeforePayload = 0
    }

    accepts(item: ItemType): boolean {
        return true
    }

    hasRoom(type: ItemType): boolean {
        return true
    }

    deposit(item: Item): void {
        // Do nothing for now
    }

    delete(): void {
        this.alive = false
    }

    isAlive(): boolean {
        return this.alive
    }

    update(elapsedTime: number, game: SurfaceCleanerGame) {
        if (this.store > 0) {
            const sellAmount = Math.min(elapsedTime * game.sellRate * SiloSettings.sellFraction, this.store)

            this.store -= sellAmount
            game.money += sellAmount * game.conversionRate / 1000
        }

        if (this.payloadTime > 0) {
            this.payloadTime -= elapsedTime
            return
        }
    }

    triggerAnimation(adding: number) {
        if (this.payloadTime > 0) {
            throw Error('Triggered animation on Silo already mid-animation')
        }

        this.storeBeforePayload = this.store
        this.store += adding
        this.payloadTime = SiloSettings.payloadTime
    }

    draw(ctx: CanvasRenderingContext2D) {
        ctx.fillStyle = this.payloadTime > 0
            ? '#660066'
            : 'purple'
        ctx.beginPath()
        ctx.arc(
            CELL_SIZE / 2,
            CELL_SIZE / 2,
            ACTIVITY_RADIUS / 2,
            0,
            2 * Math.PI,
        )
        ctx.fill()

        const progressFraction = this.payloadTime > 0
            ? lerp(
                this.payloadTime / SiloSettings.payloadTime,
                this.store,
                this.storeBeforePayload
            ) / SiloSettings.storeCap
            : this.store / SiloSettings.storeCap

        ctx.fillStyle = '#00000044'
        ctx.beginPath()
        ctx.arc(
            CELL_SIZE / 2,
            CELL_SIZE / 2,
            ACTIVITY_RADIUS / 2.2,
            0,
            2 * Math.PI * progressFraction,
        )
        ctx.lineTo(CELL_SIZE / 2, CELL_SIZE / 2)
        ctx.fill()
    }
}
