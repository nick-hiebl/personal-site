import { GameInstance } from '../core/GameInstance'
import { Vector } from '../core/Vector'

import { BuildMenu, isRailOption, type BuildMenuOption } from './BuildMenu'
import { CollectableChunkWorld } from './chunks/CollectableChunkWorld'
import { IntCoord } from './core/IntCoord'
import { Rect } from './core/Rect'
import { BuildGridWorld } from './entities/BuildGrid'
import { CollectorChunkWorld, CollectorSettings } from './entities/Collector'
import { Player } from './entities/Player'
import { SELL_DISTANCE, Seller } from './entities/Seller'
import { Silo } from './entities/Silo'
import { RobotSettings } from './settings/RobotSettings'
import { SiloSettings } from './settings/SiloSettings'
import { StoreSettings } from './settings/StoreSettings'
import { SurfaceCleanerStore } from './Store'
import { drawFrame } from './world/Bundle'
import {
    BUNDLE_SCALE,
    BUNDLE_SIZE,
    CELL_SIZE,
    FULL_WORLD_HEIGHT,
    FULL_WORLD_WIDTH,
    WORLD_HEIGHT,
    WORLD_WIDTH,
} from './world/constants'
import { flipRail, railToShopType, rotateRail } from './world/rail-utils'
import { RailGrid } from './world/RailGrid'

const WIDTH = 1440
const HEIGHT = 810

const EDGE_BUFFER = 40

// 1 cell per millisecond
const SELL_RATE = 3

const CAMERA_OFFSET = new Vector(-WIDTH / 2, -HEIGHT / 2)

const createTempCtx = (width: number, height: number): {
    canvas: HTMLCanvasElement;
    ctx: CanvasRenderingContext2D;
} => {
    const canvas: HTMLCanvasElement = document.createElement('canvas')
    canvas.width = width
    canvas.height = height

    const ctx = canvas.getContext('2d')!

    return { canvas, ctx }
}

export type CommonUpdate = {
    elapsedTime: number
    game: SurfaceCleanerGame
}

export class SurfaceCleanerGame extends GameInstance {
    innerCanvas: HTMLCanvasElement
    innerCtx: CanvasRenderingContext2D

    mapCanvas: HTMLCanvasElement
    mapCtx: CanvasRenderingContext2D

    mapHotCanvas: HTMLCanvasElement
    mapHotCtx: CanvasRenderingContext2D

    tempCanvas: HTMLCanvasElement
    tempCtx: CanvasRenderingContext2D

    gameTime: number = 0

    railGrid: RailGrid
    collectables: CollectableChunkWorld
    collectors: CollectorChunkWorld
    buildGrid: BuildGridWorld

    camera: Vector

    players: Player[]

    sellRate: number
    conversionRate: number

    clearedCells: number
    lastMoney: number
    money: number

    store: SurfaceCleanerStore
    buildMenu: BuildMenu

    isMapEnabled: boolean = false
    isMapOpen: boolean = false
    zoomLevel: number = 0.9

    constructor(canvas: HTMLCanvasElement) {
        super(canvas)

        const { canvas: innerCanvas, ctx: innerCtx } = createTempCtx(WIDTH + 2 * EDGE_BUFFER, HEIGHT + 2 * EDGE_BUFFER)
        this.innerCanvas = innerCanvas, this.innerCtx = innerCtx

        const { canvas: mapCanvas, ctx: mapCtx } = createTempCtx(WORLD_WIDTH, WORLD_HEIGHT)
        this.mapCanvas = mapCanvas, this.mapCtx = mapCtx

        const { canvas: mapHotCanvas, ctx: mapHotCtx } = createTempCtx(WORLD_WIDTH, WORLD_HEIGHT)
        this.mapHotCanvas = mapHotCanvas, this.mapHotCtx = mapHotCtx

        const { canvas: tempCanvas, ctx: tempCtx } = createTempCtx(WORLD_WIDTH, WORLD_HEIGHT)
        this.tempCanvas = tempCanvas, this.tempCtx = tempCtx

        this.ctx.imageSmoothingEnabled = false

        this.camera = new Vector(0, 0)

        this.buildGrid = new BuildGridWorld()
        this.railGrid = new RailGrid()
        this.collectables = new CollectableChunkWorld()
        this.collectors = new CollectorChunkWorld()

        const origin = new Vector((FULL_WORLD_WIDTH + BUNDLE_SIZE * CELL_SIZE) / 2, (FULL_WORLD_HEIGHT + BUNDLE_SIZE * CELL_SIZE) / 2)

        this.buildGrid.placeStructureAt(origin, new Seller())
        this.players = [
            new Player(origin),
        ]

        this.sellRate = SELL_RATE
        this.conversionRate = 1

        this.clearedCells = 0
        this.lastMoney = 0
        this.money = 3000

        this.store = new SurfaceCleanerStore()
        this.buildMenu = new BuildMenu()

        this.listenToKey('KeyB', () => this.onBuildPressed())
        this.listenToKey('Escape', () => this.onEscPressed())
        this.listenToKey('KeyM', () => this.onMapPressed())
        this.listenToKey('KeyR', this.onRotatePressed.bind(this))
        this.listenToKey('KeyQ', this.onQPressed.bind(this))
        this.listenToKey('KeyH', this.onHorizontalFlip.bind(this))
        this.listenToKey('KeyV', this.onVerticalFlip.bind(this))
    }

    onBuildPressed() {
        if (this.isMapOpen) {
            return
        }

        this.buildMenu.setOpen((c) => !c)
    }

    onEscPressed() {
        this.isMapOpen = false
        this.buildMenu.setOpen(false)
    }

    onMapPressed() {
        this.isMapOpen = !this.isMapOpen && this.isMapEnabled

        if (this.isMapOpen) {
            this.buildMenu.setOpen(false)
        }
    }

    onQPressed() {
        const selected = this.buildMenu.state.selected

        if (selected) {
            this.buildMenu.select(undefined)
        } else {
            const targetPos = this.getMouseTargetPos()

            if (!targetPos) {
                return
            }

            const entity = this.buildGrid.getStructureAt(targetPos)

            if (entity) {
                if (entity instanceof Seller) {
                    this.buildMenu.select('store')
                    return
                } else if (entity instanceof Silo) {
                    this.buildMenu.select('silo')
                    return
                }
            }

            const railState = this.railGrid.getStructureAt(targetPos)

            if (railState) {
                const railType = railToShopType(railState)
                this.buildMenu.select(railType)
                this.buildMenu.railState = { ...railState }
            }
        }
    }

    onRotatePressed(e: KeyboardEvent) {
        const selected = this.buildMenu.state.selected
        const railState = this.buildMenu.railState

        if (isRailOption(selected) && railState) {
            this.buildMenu.railState = rotateRail(railState, e.shiftKey)
        }
    }

    onHorizontalFlip() {
        const selected = this.buildMenu.state.selected
        const railState = this.buildMenu.railState

        if (isRailOption(selected) && railState) {
            this.buildMenu.railState = flipRail(railState, 'horizontal')
        }
    }

    onVerticalFlip() {
        const selected = this.buildMenu.state.selected
        const railState = this.buildMenu.railState

        if (isRailOption(selected) && railState) {
            this.buildMenu.railState = flipRail(railState, 'vertical')
        }
    }

    getMouseTargetPos(mousePos = this.mousePos): Vector | undefined {
        if (!mousePos || isNaN(mousePos.x) || isNaN(mousePos.y)) {
            return
        }

        return this.camera.add(mousePos).add(CAMERA_OFFSET)
    }

    onClick(mousePos: Vector) {
        const targetPos = this.getMouseTargetPos(mousePos)

        if (!targetPos) {
            return
        }

        const selected = this.buildMenu.state.selected

        if (!this.buildMenu.state.open || !selected) {
            return
        }

        if (selected === 'delete-rail') {
            this.railGrid.deleteStructureAt(targetPos)
        } else if (selected === 'delete') {
            const deletedEntity = this.buildGrid.deleteStructureAt(targetPos)

            if (deletedEntity === undefined) {
                return
            }

            if (deletedEntity instanceof Silo) {
                this.money += SiloSettings.cost
            } else if (deletedEntity instanceof Seller) {
                this.money += StoreSettings.cost
            }

            return
        }

        if (isRailOption(selected)) {
            const railState = this.buildMenu.railState
            if (railState) {
                this.railGrid.placeStructureAt(targetPos, railState)
            }
            return
        }

        switch (selected) {
            // Robot can be placed even in conflicting space
            case 'robot':
                break
            default:
                if (this.buildGrid.getStructureAt(targetPos)) {
                    return
                }
                break
        }

        switch (selected) {
            case 'robot':
                if (this.money >= CollectorSettings.cost) {
                    this.money -= CollectorSettings.cost
                    this.collectors.insertEntity(targetPos)
                }
                break
            case 'silo':
                if (this.money >= SiloSettings.cost) {
                    this.money -= SiloSettings.cost
                    const silo = new Silo()
                    this.buildGrid.placeStructureAt(targetPos, silo)
                }
                break
            case 'store':
                if (this.money >= StoreSettings.cost) {
                    this.money -= StoreSettings.cost
                    const store = new Seller()
                    this.buildGrid.placeStructureAt(targetPos, store)
                }
                break
        }
    }

    update(rawElapsedTime: number) {
        // Capping elapsedTime to 10fps, to prevent crazy stutter behavior during lag spikes or browser inactivity
        const elapsedTime = Math.min(rawElapsedTime, 100)

        this.gameTime += elapsedTime

        this.collectables.init(Rect.around(this.players[0].position, WIDTH))

        if (this.isMapOpen) {
            const zoomStep = +(this.keys.get('BracketRight') ?? false) - +(this.keys.get('BracketLeft') ?? false)

            this.zoomLevel = Math.max(0, Math.min(this.zoomLevel + zoomStep * elapsedTime / 1000, 10))
        }

        if (this.players[0]) {
            this.camera = this.players[0].position
        }

        this.collectables.update({ elapsedTime })
        this.collectors.update({ elapsedTime, game: this })

        this.players.forEach((player, playerIndex) => {
            const directionalInput = playerIndex === 0
                ? new Vector(
                    (this.keys.get('KeyD') ? 1 : 0) + (this.keys.get('KeyA') ? -1 : 0),
                    (this.keys.get('KeyS') ? 1 : 0) + (this.keys.get('KeyW') ? -1 : 0),
                )
                : new Vector(0, 0)
            player.update(elapsedTime, directionalInput)
        })

        let someShopActive = false
        this.buildGrid.findStructures<Seller>(
            Rect.around(this.players[0].position, SELL_DISTANCE),
            (s) => s instanceof Seller,
            (target) => {
                if (this.players[0].position.diff(target.pos).magnitude() <= SELL_DISTANCE) {
                    someShopActive = true
                }
            },
        )

        if (this.money !== this.lastMoney) {
            this.store.onUpdateMoney(this.money)
            this.buildMenu.onUpdateMoney(this.money)
        }
        this.lastMoney = this.money

        this.store.setOpen(someShopActive)
    }

    drawMap() {
        this.ctx.fillStyle = 'black'
        this.ctx.fillRect(0, 0, WIDTH, HEIGHT)

        const zoom = Math.exp(this.zoomLevel * 3)

        const mapOffset = this.players[0].position
            .scale(-zoom / BUNDLE_SCALE)

        const mapShift = mapOffset.diff(CAMERA_OFFSET)

        const screenRect = Rect.around(
            this.players[0].position,
            ...CAMERA_OFFSET.scale(-BUNDLE_SCALE / zoom).toXY(),
        )

        const drawAtPositions = (positions: { position: Vector }[], radius: number) => {
            this.ctx.beginPath()
            positions.forEach(({ position }) => {
                const mapPos = position.scale(zoom / BUNDLE_SCALE).add(mapShift)
                this.ctx.moveTo(mapPos.x, mapPos.y)
                this.ctx.ellipse(mapPos.x, mapPos.y, radius, radius, 0, 0, 2 * Math.PI)
            })
            this.ctx.fill()
        }

        this.buildGrid.drawForMap(this.ctx, mapShift, zoom, screenRect)

        this.ctx.fillStyle = '#0088ff'
        drawAtPositions(this.players, 5)

        this.railGrid.drawForMap(this.ctx, mapShift, zoom, screenRect)
    }

    draw() {
        if (this.isMapOpen) {
            this.drawMap()
            return
        }

        this.ctx.fillStyle = '#222'
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height)

        this.innerCtx.clearRect(0, 0, this.innerCanvas.width, this.innerCanvas.height)

        const cameraTopLeft = this.camera.add(CAMERA_OFFSET)
        const screenRect = new Rect(
            ...cameraTopLeft.toXY(),
            WIDTH,
            HEIGHT,
        )

        for (let x = Math.floor(cameraTopLeft.x / BUNDLE_SCALE); x <= Math.ceil((cameraTopLeft.x + this.canvas.width) / BUNDLE_SCALE); x++) {
            for (let y = Math.floor(cameraTopLeft.y / BUNDLE_SCALE); y <= Math.ceil((cameraTopLeft.y + this.canvas.height) / BUNDLE_SCALE); y++) {
                drawFrame(this.ctx, cameraTopLeft, x, y, false)
            }
        }

        this.collectables.draw(this.ctx, screenRect, cameraTopLeft)
        this.buildGrid.draw(this.ctx, screenRect, cameraTopLeft)

        this.collectors.draw(this.ctx, screenRect, cameraTopLeft)

        this.players.forEach((player) => {
            this.ctx.fillStyle = '#0088ff'
            this.ctx.fillRect(player.position.x - 5 - cameraTopLeft.x, player.position.y - 5 - cameraTopLeft.y, 10, 10)
        })

        const mainPlayer = this.players[0]

        if (mainPlayer) {
            const closest = this.buildGrid.getRareStructures<Seller>('store')
                .reduce<{ store: Seller; pos: Vector; distance: number } | undefined>(
                    (closest, { buildable: store, pos }) => {
                        const distance = mainPlayer.position.diff(pos).magnitude()

                        if (!closest || distance < closest.distance) {
                            return {
                                store,
                                pos,
                                distance: mainPlayer.position.diff(pos).magnitude(),
                            }
                        }

                        return closest
                    },
                    undefined,
                )

            if (closest) {
                const vectorTo = closest.pos.diff(mainPlayer.position)

                if (vectorTo.magnitude() > 1000) {
                    const angleTo = Math.atan2(vectorTo.y, vectorTo.x)

                    this.ctx.save()
                    this.ctx.translate(mainPlayer.position.x - cameraTopLeft.x, mainPlayer.position.y - cameraTopLeft.y)
                    this.ctx.rotate(angleTo)

                    this.ctx.fillStyle = 'red'
                    this.ctx.beginPath()
                    this.ctx.moveTo(30, 0)
                    this.ctx.lineTo(20, 10)
                    this.ctx.lineTo(20, -10)
                    this.ctx.lineTo(30, 0)
                    this.ctx.fill()

                    this.ctx.restore()
                }
            }
        }

        if (mainPlayer) {
            this.ctx.strokeStyle = 'green'
            this.ctx.lineWidth = 4
            this.ctx.strokeRect(16, HEIGHT - 16 - 100 - 12, 32, 100 + 12)
            const capacity = Math.min(1, mainPlayer.store / mainPlayer.storeCap) * 100

            this.ctx.fillStyle = 'green'
            this.ctx.fillRect(22, HEIGHT - 16 - 6, 20, -capacity)
        }

        this.railGrid.draw(
            this.ctx,
            screenRect,
            cameraTopLeft,
        )

        this.ctx.fillStyle = `#00000066`
        this.ctx.fillRect(6, 6, 230, 40)

        this.ctx.fillStyle = 'green'
        this.ctx.font = '24px sans-serif'
        this.ctx.fillText(`$${this.money.toFixed(2)}`, 16, 34)

        if (mainPlayer) {
            const x = Math.floor(mainPlayer.position.x / BUNDLE_SCALE)
            const y = Math.floor(mainPlayer.position.y / BUNDLE_SCALE)

            const cX = WORLD_WIDTH / 2
            const cY = WORLD_HEIGHT / 2

            const latitude = y <= cY ? `N${cY - y}` : `S${y - cY}`
            const longitude = x < cX ? `W${cX - x}` : `E${x - cX}`

            this.ctx.fillText(`${latitude}, ${longitude}`, 120, 34)
        }

        const targetPos = this.getMouseTargetPos(this.mousePos)
        const selected = this.buildMenu.state.selected
        if (targetPos && this.buildMenu.state.open && selected) {
            const COSTS: Partial<Record<BuildMenuOption, number>> = {
                robot: RobotSettings.cost,
                silo: SiloSettings.cost,
                store: StoreSettings.cost,
            }
            const cost = COSTS[selected] ?? 0
            const canAfford = this.money >= cost

            const bundle = new IntCoord(...targetPos.scale(1 / BUNDLE_SCALE).floor().toXY())
            const bundleCenter = bundle.add(new IntCoord(0.5, 0.5)).scale(BUNDLE_SCALE)
            const worldPos = targetPos.scale(1 / CELL_SIZE).floor().add(new Vector(0.5, 0.5)).scale(CELL_SIZE)

            if (selected === 'delete-rail' || selected === 'delete') {
                this.ctx.beginPath()
                this.ctx.strokeStyle = 'red'
                this.ctx.lineWidth = 4
                const center = selected === 'delete-rail' ? bundleCenter : worldPos
                const { x, y } = center.diff(cameraTopLeft)
                const scale = selected === 'delete-rail' ? BUNDLE_SCALE / 2 : CELL_SIZE / 2
                this.ctx.moveTo(x - scale, y - scale)
                this.ctx.lineTo(x + scale, y + scale)
                this.ctx.moveTo(x - scale, y + scale)
                this.ctx.lineTo(x + scale, y - scale)
                this.ctx.stroke()
            } else if (isRailOption(selected)) {
                const railState = this.buildMenu.railState

                if (railState) {
                    this.railGrid.drawRailGridCell(this.ctx, cameraTopLeft, bundle, railState)
                }
            } else {
                const drawPos = worldPos.diff(cameraTopLeft)

                const hasRoom = !this.buildGrid.getStructureAt(targetPos)

                this.ctx.fillStyle = canAfford && hasRoom ? 'blue' : 'red'

                const targetRadius = selected === 'silo' ? 20 : 3
                this.ctx.beginPath()
                this.ctx.ellipse(
                    drawPos.x,
                    drawPos.y,
                    targetRadius,
                    targetRadius,
                    0,
                    0,
                    2 * Math.PI,
                )
                this.ctx.fill()
            }
        }
    }
}
