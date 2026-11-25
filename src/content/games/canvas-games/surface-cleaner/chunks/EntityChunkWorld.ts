import { Vector } from '../../core/Vector'
import { IntCoord } from '../core/IntCoord'
import { Map2D } from '../core/Map2D'
import { Rect } from '../core/Rect'

import type { ChunkWorldCallback } from './ChunkWorld'

type MovingEntity<A> = {
    position: Vector
    id: number
    chunk: IntCoord
    update: (argument: A) => void
    draw: (ctx: CanvasRenderingContext2D, topLeft: Vector, chunkScale: number) => void
}

export class EntityChunkWorld<A, Entity extends MovingEntity<A>> {
    scale: number
    map: Map2D<Entity[]>
    entityMap: Map<number, Entity>
    rect: Rect

    constructor(scale: number) {
        this.scale = scale
        this.map = new Map2D()
        this.entityMap = new Map()
        this.rect = new Rect(0, 0, scale, scale)
    }

    insertEntity(position: Vector, createEntity: (pos: Vector, chunk: IntCoord) => Entity): void {
        const x = Math.floor(position.x / this.scale)
        const y = Math.floor(position.y / this.scale)

        const chunk = new IntCoord(x, y)

        const entity = createEntity(
            position.diff(chunk.scale(this.scale)),
            chunk,
        )

        this.entityMap.set(entity.id, entity)

        if (this.map.has(x, y)) {
            this.map.get(x, y)!.push(entity)
        } else {
            this.map.set(x, y, [entity])
        }
    }

    updateEntityPosition(entity: Entity): void {
        const { x, y } = entity.chunk

        if (!this.map.has(x, y)) {
            console.warn('Updating position of entity in undefined chunk:', x, y)
        }

        this.map.set(x, y, this.map.get(x, y)!.filter((e) => e.id !== entity.id))

        const stepX = Math.floor(entity.position.x / this.scale)
        const stepY = Math.floor(entity.position.y / this.scale)

        entity.position = entity.position.diff(new Vector(stepX, stepY).scale(this.scale))
        entity.chunk = new IntCoord(x + stepX, y + stepY)

        this.map.set(x + stepX, y + stepY, (this.map.get(x + stepX, y + stepY) ?? []).concat(entity))
    }

    update(argument: A) {
        const toMove: Entity[] = []

        this.entityMap.values().forEach((entity) => {
            entity.update(argument)

            if (!this.rect.contains(entity.position)) {
                toMove.push(entity)
            }
        })

        toMove.forEach((entity) => {
            this.updateEntityPosition(entity)
        })
    }

    iterate(rect: Rect, callback: ChunkWorldCallback<Entity>): void {
        const spaceRect = rect.scale(1 / this.scale).floor()

        this.map.forAllInRect(spaceRect, (entities, x, y) => {
            entities.forEach((entity) => {
                callback(entity, new IntCoord(x, y), new Vector(x, y).scale(this.scale))
            })
        })
    }
}
