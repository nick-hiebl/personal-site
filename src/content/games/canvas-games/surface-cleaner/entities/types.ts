import type { Vector } from '../../core/Vector'
import type { IntCoord } from '../core/IntCoord'

export interface Collectable {
    position: Vector
    id: number
    chunk: IntCoord
    ready: boolean
    update(args: { elapsedTime: number }): void
    harvest(): void
    available: boolean
    assign(id: number): void
}
