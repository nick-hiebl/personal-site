import { Vector } from '../../core/Vector'
import { spritesheet } from '../assets'
import { ChunkWorld } from '../chunks/ChunkWorld'
import { IntCoord } from '../core/IntCoord'
import type { Rect } from '../core/Rect'
import type { Item } from '../items/types'
import { Settings } from '../settings/Settings'
import { chooseRandomN } from '../utils/random'
import { BUNDLE_SCALE } from '../world/constants'

import { nextEntityId } from './entity-id'
import type { Collectable } from './types'

type Update = {
    elapsedTime: number
}

export class Flower implements Collectable {
    position: Vector
    id: number
    chunk: IntCoord
    ready: boolean
    reflowerTime: number
    assignment: number | undefined

    constructor(position: Vector, chunk: IntCoord) {
        this.position = position
        this.id = nextEntityId()
        this.chunk = chunk
        this.ready = true
        this.reflowerTime = 0
    }

    harvest(): Item {
        this.ready = false
        this.reflowerTime = FlowerSettings.reflowerTime
        this.assignment = undefined

        return {
            type: 'flower',
        }
    }

    update({ elapsedTime }: Update): void {
        if (!this.ready) {
            if (this.reflowerTime < elapsedTime) {
                this.ready = true
                this.reflowerTime = 0
            } else {
                this.reflowerTime -= elapsedTime
            }
        }
    }

    available(_id: number, _desiredCount: number): number {
        if (!this.ready) {
            return 0
        }
        if (this.assignment === undefined) {
            return 1
        }
        return 0
    }

    stillAssigned(id: number): number {
        if (this.assignment !== id) {
            return 0
        }

        return this.ready ? 1 : 0
    }

    assign(id: number): void {
        this.assignment = id
    }

    draw(ctx: CanvasRenderingContext2D): void {
        ctx.drawImage(
            spritesheet,
            this.ready ? 32 : 16,
            0,
            16,
            16,
            Math.round(this.position.x) - 8,
            Math.round(this.position.y) - 16,
            16,
            16,
        )
    }
}

export class FlowerChunkWorld extends ChunkWorld<Flower[]> {
    constructor() {
        super(BUNDLE_SCALE * 2)
    }

    init(rect: Rect): void {
        super.init(rect, (x, y) => {
            const chunk = new IntCoord(x, y)
            const blockAreaW = this.scale / (Math.random() * 2 + 2)
            const blockLeft = Math.random() * (this.scale - blockAreaW)
            const blockTop = Math.random() * (this.scale - blockAreaW)

            const items = []

            const STEPS = 3
            const include = chooseRandomN(STEPS * STEPS, Math.floor(Math.random() * 3 + 3))

            for (let x = 0; x < STEPS; x++) {
                for (let y = 0; y < STEPS; y++) {
                    if (!include[x * STEPS + y]) {
                        continue
                    }
                    items.push(new Flower(
                        new Vector(
                            blockLeft + (x + Math.random() * 0.75) * blockAreaW / STEPS,
                            blockTop + (y + Math.random() * 0.75) * blockAreaW / STEPS,
                        ),
                        chunk,
                    ))
                }
            }

            return items
        })
    }

    update({ elapsedTime }: { elapsedTime: number }) {
        this.map.forAll((flowers) => {
            flowers.forEach((flower) => {
                flower.update({ elapsedTime })
            })
        })
    }

    draw(ctx: CanvasRenderingContext2D, screenRect: Rect, topLeft: Vector) {
        ctx.fillStyle = 'green'
        ctx.beginPath()
        this.iterate(screenRect, (flowers, _, cellPos) => {
            flowers.forEach((flower) => {
                const pos = flower.position.add(cellPos).diff(topLeft).toXY()
                ctx.moveTo(...pos)
                ctx.arc(
                    ...pos,
                    5,
                    0,
                    2 * Math.PI,
                )
            })
        })
        ctx.fill()

        ctx.fillStyle = '#eb34eb'
        ctx.beginPath()
        this.iterate(screenRect, (flowers, _, cellPos) => {
            flowers.forEach((flower) => {
                if (!flower.ready) {
                    return
                }

                const pos = flower.position
                    .add(cellPos)
                    .diff(topLeft)
                    .add(new Vector(0, -3))
                    .toXY()

                ctx.moveTo(...pos)
                ctx.arc(
                    ...pos,
                    3,
                    0,
                    2 * Math.PI,
                )
            })
        })
        ctx.fill()
    }
}

class FlowerSettingsC extends Settings {
    reflowerTime: number

    constructor() {
        super('Flower')
        this.reflowerTime = 2_000
    }
}

export const FlowerSettings = new FlowerSettingsC()
