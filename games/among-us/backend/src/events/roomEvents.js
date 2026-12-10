import {PlayersManager} from "../managers/players.manager.js";
import {RoomsManager} from "../managers/rooms.manager.js";
import {socketToPlayerId} from "../socketPlayers.js";

export const registerRoomEvents = (io, socket) => {
    /**
     * @param {{id: string, name: string, color: string}} data
     */
    const playerRegister = (data = {}) => {
        const playerId = String(socket.id);
        const name = String(data.name || "Player").trim().slice(0, 20) || "Player";
        const color = String(data.color || "red").slice(0, 24);
        PlayersManager.createPlayer(playerId, name, color);
        socketToPlayerId.set(socket.id, playerId);
        socket.emit('player:registered', { playerId });
    }
    const playerUnregister = (data = {}) => {
        const playerId = socketToPlayerId.get(socket.id);
        if (!playerId || String(data.playerId || "") !== playerId) return;
        const player = PlayersManager.getPlayer(playerId);
        if (player?.roomId) {
            const roomId = player.roomId;
            const result = RoomsManager.players.remove(roomId, player);
            socket.to(roomId).emit("player:left", { playerId });
            if (result.deleted) io.emit("room:deleted", { roomId });
        }
        PlayersManager.deletePlayer(playerId);
        socketToPlayerId.delete(socket.id);
        socket.emit('player:unregistered');
    }
    /**
     * @param {{hostId : string, roomId}} data
     */
    const roomCreate = (data) => {
        console.log("Room create received:", data);
        const registeredId = socketToPlayerId.get(socket.id);
        if (!registeredId || String(data.hostId || "") !== registeredId) return;
        const player = PlayersManager.getPlayer(registeredId);
        if (!player) {
            console.error("Player not found for room creation:", data.hostId);
            return;
        }
        const room = RoomsManager.createRoom(data.roomId, player);
        if (!room) {
            socket.emit("room:join:error", { message: "That room code is already in use." });
            return;
        }
        io.emit("room:created", {roomId: data.roomId, room: room});
        roomJoin({playerId: data.hostId, roomId: data.roomId});
    }
    /**
     * @param {{playerId : string, roomId: string}} data
     */
    const roomJoin = (data) => {
        console.log("Room join received:", data);
        if (!data?.playerId || !data?.roomId) {
            socket.emit("room:join:error", {message: "Missing playerId or roomId"});
            return;
        }

        const registeredId = socketToPlayerId.get(socket.id);
        if (!registeredId || String(data.playerId) !== registeredId) {
            socket.emit("room:join:error", {message: "Player identity does not match this connection."});
            return;
        }

        let player = PlayersManager.getPlayer(registeredId);
        if (!player) {
            socket.emit("room:join:error", {message: "Player not registered. Register first."});
            console.error("Player not found for room join:", data.playerId);
            return;
        }

        if (player.roomId && player.roomId !== data.roomId) {
            roomLeave({playerId: data.playerId});
        }

        const room = RoomsManager.fetchRoom(data.roomId);
        if (!room || room.started) {
            socket.emit("room:join:error", {message: "Room not found or game already started"});
            console.error("Room not found or game already started:", data.roomId);
            return;
        }

        player = RoomsManager.players.add(data.roomId, player);
        socket.join(data.roomId);
        // TODO remove sending whole room object with imposter
        socket.emit("room:joined", {roomId: data.roomId, room, player, started: room.started});
        socket.to(data.roomId).emit("player:joined", {player, roomId: data.roomId});
    }
    const roomLeave = (data) => {
        console.log("Room leave received:", data);
        const registeredId = socketToPlayerId.get(socket.id);
        if (!registeredId || String(data.playerId || "") !== registeredId) return;
        const player = PlayersManager.getPlayer(registeredId);
        if (!player) return;

        const roomId = player.roomId;
        if (!roomId) {
            PlayersManager.resetPlayer(data.playerId);
            return;
        }

        const { deleted } = RoomsManager.players.remove(roomId, player);
        PlayersManager.resetPlayer(data.playerId);
        const win = RoomsManager.checkWin(roomId);
        console.log("Win condition check after player leave:", win);
        if (win !== null) {
            io.to(roomId).emit("game:ended", { roomId, isImposter: win });
        }
        io.to(roomId).emit("player:left", { playerId: player.id });
        PlayersManager.setRoomId(player.id, null);
        socket.leave(roomId);
        if (deleted) {
            io.emit("room:deleted", { roomId });
        }
    }
    const gameStart = (data) => {
        console.log("Game start received:", data);
        const room = RoomsManager.fetchRoom(data.roomId);
        if (!room) {
            console.error("Room not found or could not start game:", data.roomId);
            socket.emit('game:notif', {message: "Room not found"});
            return;
        }
        const requesterId = socketToPlayerId.get(socket.id);
        if (!requesterId || requesterId !== room.host?.id || room.started) {
            socket.emit('game:notif', {message: "Only the room host can start a game, and a started game cannot be restarted."});
            return;
        }
        console.log("Room data for game start:", room);
        if (Object.values(room.players).length <= 1) {
            console.error("Not enough players in room, cannot start game:", data.roomId);
            socket.emit('game:notif', {message: "Need at least 2 players to start the game"});
            return;
        }
        RoomsManager.startGame(data.roomId);
        io.to(data.roomId).emit("game:started", data);
    }
    const sendMessage = (data = {}) => {
        const playerId = socketToPlayerId.get(socket.id);
        const room = RoomsManager.fetchRoom(data.roomId);
        if (!playerId || String(data.playerId || "") !== playerId || !room?.players[playerId]) return;
        const message = String(data.message || "").trim().slice(0, 240);
        if (!message) return;
        io.to(data.roomId).emit("room:message", { playerId, message });
    }
    const disconnect = (reason) => {
        console.log("Socket disconnected. Reason:", reason);
        // Handle unexpected disconnections by cleaning up the player
        const playerId = socketToPlayerId.get(socket.id);
        if (playerId) {
            console.log("Cleaning up disconnected player:", playerId);
            const player = PlayersManager.getPlayer(playerId);
            if (player && player.roomId) {
                const roomId = player.roomId;
                const {deleted} = RoomsManager.players.remove(roomId, player);
                socket.to(roomId).emit("player:left", {playerId: player.id});
                PlayersManager.deletePlayer(playerId);

                // Check win condition after player removal
                const win = RoomsManager.checkWin(roomId);
                if (!(win === null)) {
                    io.to(roomId).emit("game:ended", {roomId, isImposter: win});
                }

                if (deleted) {
                    io.emit("room:deleted", {roomId});
                }
            }
            socketToPlayerId.delete(socket.id);
        }
    }
    const playerDisconnect = (data = {}) => {
        const playerId = socketToPlayerId.get(socket.id);
        if (!playerId || String(data.playerId || "") !== playerId) return;
        const player = PlayersManager.getPlayer(playerId);
        if (player?.roomId) {
            const roomId = player.roomId;
            const result = RoomsManager.players.remove(roomId, player);
            socket.to(roomId).emit("player:left", { playerId });
            const win = RoomsManager.checkWin(roomId);
            if (win !== null) io.to(roomId).emit("game:ended", { roomId, isImposter: win });
            if (result.deleted) io.emit("room:deleted", { roomId });
        }
        PlayersManager.deletePlayer(playerId);
        socketToPlayerId.delete(socket.id);
    }
    socket.on("log", (data) => {
        console.log(data)
    });
    socket.on("player:register", playerRegister);
    socket.on("player:unregister", playerUnregister);
    socket.on("player:disconnect", playerDisconnect);
    socket.on("room:create", roomCreate);
    socket.on("room:join", roomJoin);
    socket.on("room:leave", roomLeave);
    socket.on("game:start", gameStart);
    socket.on("room:send:message", sendMessage);
    socket.on("disconnect", disconnect);
    // TODO cleanup old imposter sending logic
}
