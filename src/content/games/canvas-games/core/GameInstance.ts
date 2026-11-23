import { Vector } from './Vector'

export class GameInstance {
    canvas: HTMLCanvasElement
    ctx: CanvasRenderingContext2D

    isLooping: boolean
    lastTime: number

    mousePos: Vector | undefined
    mouseDown: boolean
    keys: Map<string, boolean>
    keyListeners: Map<string, ((e: KeyboardEvent) => void)[]>

    constructor(canvas: HTMLCanvasElement) {
        this.canvas = canvas

        const ctx = canvas.getContext('2d')

        if (!ctx) {
            throw Error('No canvas provided!')
        }

        this.ctx = ctx

        this.ctx.clearRect(0, 0, canvas.width, canvas.height)

        this.isLooping = false
        this.lastTime = performance.now()

        this.mouseDown = false
        this.keys = new Map()
        this.keyListeners = new Map()

        this.canvas.addEventListener('mousemove', e => {
            const box = this.canvas.getBoundingClientRect()

            this.mousePos = new Vector(
                (e.clientX - box.x) / box.width * canvas.width,
                (e.clientY - box.y) / box.height * canvas.height,
            )
        })

        this.canvas.addEventListener('mouseleave', () => {
            this.mousePos = undefined
            this.mouseDown = false
        })

        this.canvas.addEventListener('mousedown', () => {
            this.mouseDown = true
        })

        this.canvas.addEventListener('mouseup', () => {
            this.mouseDown = false
        })

        this.canvas.addEventListener('click', (e) => {
            const box = this.canvas.getBoundingClientRect()

            this.mousePos = new Vector(
                (e.clientX - box.x) / box.width * canvas.width,
                (e.clientY - box.y) / box.height * canvas.height,
            )

            this.onClick(this.mousePos)
        })

        this.canvas.addEventListener('contextmenu', (e) => {
            e.preventDefault()
        })

        document.addEventListener('keydown', (e: KeyboardEvent) => {
            this.keys.set(e.code, true)
            this.keyListeners.get(e.code)?.forEach((callback) => {
                callback(e)
            })
        })

        document.addEventListener('keyup', (e) => {
            this.keys.set(e.code, false)
        })
    }

    listenToKey(keyCode: string, callback: (e: KeyboardEvent) => void): void {
        if (!this.keyListeners.has(keyCode)) {
            this.keyListeners.set(keyCode, [])
        }

        this.keyListeners.get(keyCode)!.push(callback)
    }

    removeKeyListener(keyCode: string, callback: (e: KeyboardEvent) => void): void {
        this.keyListeners.set(
            keyCode,
            this.keyListeners.get(keyCode)?.filter((item) => item !== callback) ?? [],
        )
    }

    start() {
        this.isLooping = true
        this.lastTime = performance.now()

        this.mainTick()
    }

    onClick(_mousePos: Vector) {
        // Do nothing here
    }

    mainTick() {
        const currentTime = performance.now()

        const elapsedTime = currentTime - this.lastTime

        this.lastTime = currentTime

        this.update(elapsedTime)
        this.draw()

        if (this.isLooping) {
            requestAnimationFrame(() => this.mainTick())
        }
    }

    update(elapsedTime: number) {}

    draw() {}
}
