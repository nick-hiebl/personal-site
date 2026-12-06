import type { IntCoord } from './IntCoord'
import type { Rect } from './Rect'

type Map2DCallback<Data> = (data: Data, x: number, y: number) => void

export class Map2D<Data> {
    private map: Map<number, Map<number, Data>>

    /**
     * Stores the number of keys present in each x column
     */
    private count: Map<number, number>

    constructor() {
        this.map = new Map()
        this.count = new Map()
    }

    get(x: number, y: number): Data | undefined {
        return this.map.get(x)?.get(y)
    }

    getCoord({ x, y }: IntCoord): Data | undefined {
        return this.get(x, y)
    }

    set(x: number, y: number, value: Data): void {
        if (!this.map.has(x)) {
            this.map.set(x, new Map())
        }

        const column = this.map.get(x)!

        if (!column.has(y)) {
            this.count.set(x, (this.count.get(x) ?? 0) + 1)
        }

        column.set(y, value)
    }

    setCoord({ x, y }: IntCoord, value: Data): void {
        this.set(x, y, value)
    }

    has(x: number, y: number): boolean {
        return this.map.has(x) && this.map.get(x)!.has(y)
    }

    hasCoord({ x, y }: IntCoord): boolean {
        return this.has(x, y)
    }

    delete(x: number, y: number): void {
        const column = this.map.get(x)

        if (!column) {
            return
        }

        if (column.has(y)) {
            const currentCount = this.count.get(x) ?? 0

            if (currentCount === 0) {
                console.warn('Deleting from empty column with a defined cell!')
            }

            if (currentCount <= 1) {
                this.count.delete(x)
            } else {
                this.count.set(x, Math.max(0, currentCount - 1))
            }
        }

        column.delete(y)
    }

    deleteCoord({ x, y }: IntCoord): void {
        this.delete(x, y)
    }

    forAllInRect(rect: Rect, callback: Map2DCallback<Data>): void {
        for (let x = rect.x; x <= rect.x + rect.width; x++) {
            if (!this.map.has(x)) {
                continue
            }

            for (let y = rect.y; y <= rect.y + rect.height; y++) {
                if (this.has(x, y)) {
                    callback(this.get(x, y)!, x, y)
                }
            }
        }
    }

    forAll(callback: Map2DCallback<Data>): void {
        for (const x of this.map.keys()) {
            const column = this.map.get(x)!
            for (const y of column.keys()) {
                const data = column.get(y)!

                callback(data, x, y)
            }
        }
    }

    isEmpty(): boolean {
        for (const value of this.count.values()) {
            if (value > 0) {
                return false
            }
        }

        return true
    }
}
