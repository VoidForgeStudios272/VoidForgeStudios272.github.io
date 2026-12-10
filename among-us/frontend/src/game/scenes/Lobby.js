import {BaseGameScene} from './BaseGameScene.js';
import { apiUrl } from '../../utils/urls.js';
import {EventBus} from '../EventBus.js';

/**
 * Waiting lobby scene - loads the authoritative role before entering a match.
 */
export class WaitingLobby extends BaseGameScene {
    constructor() {
        super('WaitingLobby');
        this.handleStartGame = this.handleStartGame.bind(this);
        this.startingMatch = false;
        this.ready = false;
        this.readyPromise = Promise.resolve(false);
    }

    init(data) {
        this.startingMatch = false;
        this.ready = false;
        this.readyPromise = Promise.resolve(false);
        this.config = data || {};
        console.log('Lobby Scene started with', data);
    }

    async handleStartGame(data = {}) {
        if (this.startingMatch || !this.scene?.isActive('WaitingLobby')) return;

        const roomId = String(data.roomId || this.roomId || '').trim();
        const playerId = String(data.playerId || sessionStorage.getItem('playerId') || '').trim();
        if (!roomId || !playerId) {
            console.error('Cannot start match: room or player ID is missing.');
            EventBus.emit('game-start-error', { message: 'Room information is missing. Please rejoin the lobby.' });
            return;
        }

        this.startingMatch = true;
        try {
            const lobbyReady = await this.readyPromise;
            if (!lobbyReady || !this.player) {
                throw new Error('The lobby is still loading. Please wait a moment and try again.');
            }
            const params = new URLSearchParams({ roomId, playerId });
            const response = await fetch(apiUrl('/isImposter/?' + params.toString()), {
                headers: { Accept: 'application/json' }
            });
            if (!response.ok) {
                throw new Error('Role check failed (' + response.status + ').');
            }

            const result = await response.json();
            if (typeof result?.isImposter !== 'boolean') {
                throw new Error('The server returned an invalid player role.');
            }

            // The scene may have been shut down while the network request was pending.
            if (!this.sys?.isActive() || !this.scene?.isActive('WaitingLobby')) return;

            this.scene.start('Game', { ...data, roomId, playerId, isImposter: result.isImposter });
        } catch (error) {
            console.error('Could not start match:', error);
            this.startingMatch = false;
            EventBus.emit('game-start-error', {
                message: error?.message || 'Could not load your role. Please try again.'
            });
        }
    }

    getMapConfig() {
        return {
            mapKey: 'lobbyMapJSON',
            mapJSON: 'lobby.json',
            tilesetName: 'red',
            tilesetKey: 'red',
            backgroundKey: 'lobby',
            backgroundImage: 'Lobby.png'
        };
    }

    preload() {
        this.preloadCommon();
        this.preloadMap();
    }

    create() {
        this.ready = false;
        this.readyPromise = this.createCommon().then(() => {
            this.ready = true;
            return true;
        }).catch(error => {
            this.ready = false;
            console.error('Lobby setup failed:', error);
            EventBus.emit('game-start-error', { message: 'The lobby could not finish loading. Please rejoin.' });
            return false;
        });
        // Remove only this scene's previous handler; do not clear the shared event bus.
        EventBus.off('start-game', this.handleStartGame, this);
        EventBus.on('start-game', this.handleStartGame, this);
    }

    update() {
        this.handleMovement();
    }

    shutdown() {
        this.ready = false;
        EventBus.off('start-game', this.handleStartGame, this);
        super.shutdown();
    }
}