import {BaseGameScene} from './BaseGameScene.js';
import { socketService } from '../../services/socket.js';
import {EventBus} from '../EventBus.js';

function requestPlayerRole(roomId, playerId) {
    const socket = socketService.getSocket();
    if (!socket?.connected) {
        return Promise.reject(new Error('Your connection to the game server was lost. Please reconnect.'));
    }

    return new Promise((resolve, reject) => {
        let timeoutId = null;
        const cleanup = () => {
            if (timeoutId !== null) clearTimeout(timeoutId);
            socket.off('game:role', onRole);
            socket.off('game:role:error', onError);
        };
        const onRole = (result = {}) => {
            if (result.roomId !== roomId || result.playerId !== playerId) return;
            cleanup();
            if (typeof result.isImposter !== 'boolean') {
                reject(new Error('The server returned an invalid player role.'));
                return;
            }
            resolve(result.isImposter);
        };
        const onError = (result = {}) => {
            if (result.roomId && result.roomId !== roomId) return;
            cleanup();
            reject(new Error(result.message || 'The server could not verify your role.'));
        };

        socket.on('game:role', onRole);
        socket.on('game:role:error', onError);
        timeoutId = setTimeout(() => {
            cleanup();
            reject(new Error('Role verification timed out. Please try again.'));
        }, 5000);
        socket.emit('game:role:request', { roomId, playerId });
    });
}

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
            const isImposter = await requestPlayerRole(roomId, playerId);

            // The scene may have been shut down while role verification was pending.
            if (!this.sys?.isActive() || !this.scene?.isActive('WaitingLobby')) return;

            this.scene.start('Game', { ...data, roomId, playerId, isImposter });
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