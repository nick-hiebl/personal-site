import { createExternalStore, type ExternalStore } from '../core/external-store'

import { RobotSettings } from './settings/RobotSettings'
import { SiloSettings } from './settings/SiloSettings'
import { StoreSettings } from './settings/StoreSettings'
import type { RailState } from './world/types'

export type RailOption = 'line' | 'bend' | 'cross' | 'split' | 'merge' | 'split-3' | 'merge-3' | 'export' | 'import'

export const RAIL_OPTIONS: RailOption[] = [
    'line', 'bend', 'cross', 'split', 'merge', 'split-3', 'merge-3', 'import', 'export',
]

export type BuildMenuOption = 'robot' | 'silo' | 'store' | 'delete' | 'delete-rail' | RailOption

export const isRailOption = (option: BuildMenuOption | RailOption | undefined): option is RailOption => {
    return !!option && RAIL_OPTIONS.includes(option as RailOption)
}

const RAIL_MAP: Record<RailOption, RailState> = {
    line: { left: 'in', right: 'out', hub: false },
    bend: { left: 'in', up: 'out', hub: false },
    cross: { left: 'in', down: 'in', up: 'out', right: 'out', hub: false },
    split: { left: 'in', down: 'out', right: 'out', hub: false },
    merge: { left: 'in', down: 'in', right: 'out', hub: false },
    'split-3': { left: 'in', up: 'out', down: 'out', right: 'out', hub: false },
    'merge-3': { left: 'in', up: 'in', down: 'in', right: 'out', hub: false },
    'export': { right: 'out', hub: true },
    'import': { left: 'in', hub: true },
}

export type BuildMenuType = {
    open: boolean
    options: { id: BuildMenuOption; cost: number; canAfford: boolean }[]
    selected?: BuildMenuOption
}

const OPTIONS: [BuildMenuOption, number][] = [
    ['robot', RobotSettings.cost],
    ['silo', SiloSettings.cost],
    ['store', StoreSettings.cost],
    ...RAIL_OPTIONS.map<[BuildMenuOption, number]>((option) => [option, 0]),
    ['delete', 0],
    ['delete-rail', 0],
]

export class BuildMenu {
    state: BuildMenuType
    railState?: RailState

    store: ExternalStore<BuildMenuType>

    constructor() {
        this.store = createExternalStore(() => this.state)

        this.state = {
            open: false,
            options: OPTIONS.map(([id, cost]) => ({
                id,
                cost,
                canAfford: false,
            })),
        }
    }

    setOpen(input: boolean | ((currentlyOpen: boolean) => boolean)) {
        if (typeof input === 'boolean') {
            this.state = {
                ...this.state,
                open: input,
                selected: undefined,
            }
            this.store.triggerUpdate()
        } else {
            const nextState = input(this.state.open)

            if (nextState !== this.state.open) {
                this.state = {
                    ...this.state,
                    open: nextState,
                    selected: undefined,
                }
                this.store.triggerUpdate()
            }
        }
    }

    onUpdateMoney(money: number) {
        const dirty = this.state.options.some((option) => {
            const canAfford = option.cost <= money

            return canAfford !== option.canAfford
        })

        if (dirty) {
            this.state = {
                ...this.state,
                options: this.state.options.map((option) => {
                    const canAfford = option.cost <= money

                    if (canAfford !== option.canAfford) {
                        return {
                            ...option,
                            canAfford,
                        }
                    }

                    return option
                })
            }
            this.store.triggerUpdate()
        }
    }

    select(option: BuildMenuOption | undefined) {
        if (this.state.selected === option) {
            return
        }

        if (option === undefined) {
            this.state = {
                ...this.state,
                selected: undefined,
            }
            this.railState = undefined
            this.store.triggerUpdate()
        } else if (this.state.options.some(o => o.id === option)) {
            this.state = {
                ...this.state,
                selected: option,
            }
            if (isRailOption(option)) {
                this.railState = {
                    ...RAIL_MAP[option],
                }
            } else {
                this.railState = undefined
            }
            this.store.triggerUpdate()
        }
    }
}
