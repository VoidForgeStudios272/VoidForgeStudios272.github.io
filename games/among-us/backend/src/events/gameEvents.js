import {RoomsManager} from "../managers/rooms.manager.js";
import {PlayersManager} from "../managers/players.manager.js";
import {socketToPlayerId} from "../socketPlayers.js";

export const registerGameEvents = (io, socket) => {
    // see comment below about playerJoin
    // /**
    //  * @param {{player: import('../types/room.type.js').Player, roomId: string}} data
    //  */
    // const playerJoin = (data) => {
    //     console.log("Player join received:", data);
    //     socket.to(data.roomId).emit("player:joined", data);
    // }

    // ====== PLAYER EVENTS ======
    const playerMove = (data = {}) => {
        const playerId = socketToPlayerId.get(socket.id);
        const requestedId = String(data.id ?? data.playerId ?? "");
        const roomId = String(data.roomId || "");
        const room = RoomsManager.fetchRoom(roomId);
        if (!playerId || requestedId !== playerId || !room?.players[playerId]) return;

        const x = Number(data.x), y = Number(data.y);
        if (!Number.isFinite(x) || !Number.isFinite(y) ||
            Math.abs(x) > 2000 || Math.abs(y) > 2000) return;
        const direction = ["left", "right"].includes(data.d) ? data.d : undefined;
        const state = { x, y, ...(direction ? { d: direction } : {}) };
        RoomsManager.players.updateState(roomId, playerId, state);
        PlayersManager.updatePlayerState(playerId, { ...state, moving: !!data.moving });
        io.to(roomId).emit("player:moved", {
            id: playerId, roomId, x, y, d: direction, moving: !!data.moving
        });
    };
    const playerAnim = (data = {}) => {
        const playerId = socketToPlayerId.get(socket.id);
        const room = RoomsManager.fetchRoom(data.roomId);
        if (!playerId || !room?.players[playerId]) return;
        io.to(data.roomId).emit("player:animation", { ...data, playerId });
    };
    const playerKill = (data = {}) => {
        const roomId = String(data.roomId || "");
        const killerId = String(data.killerId || "");
        const targetId = String(data.playerId || "");
        const room = RoomsManager.fetchRoom(roomId);
        if (socketToPlayerId.get(socket.id) !== killerId) return;
        if (!room?.started || !killerId || !targetId || killerId === targetId) return;
        if (room.imposter !== killerId) return;

        const killer = room.players[killerId];
        const target = room.players[targetId];
        if (!killer?.isAlive || !target?.isAlive) return;

        const killerState = killer.state || {};
        const targetState = target.state || {};
        const coordinates = [killerState.x, killerState.y, targetState.x, targetState.y].map(Number);
        if (!coordinates.every(Number.isFinite)) return;
        const distance = Math.hypot(coordinates[0] - coordinates[2], coordinates[1] - coordinates[3]);
        if (distance > 60) return;

        target.isAlive = false;
        const killEvent = {
            roomId,
            playerId: targetId,
            killerId,
            x: coordinates[2],
            y: coordinates[3],
            color: target.color
        };
        io.to(roomId).emit("player:killed", killEvent);

        const win = RoomsManager.checkWin(roomId);
        if (win !== null) io.to(roomId).emit("game:ended", { roomId, isImposter: win });
    }

    // ===== MEETING EVENTS ======
    const meetingStart = (data = {}) => {
        const socketPlayerId = socketToPlayerId.get(socket.id);
        if (!socketPlayerId || String(data.callerId || "") !== socketPlayerId) return;
        const meeting = RoomsManager.meetings.create(data.roomId, socketPlayerId, ({ roomId }) => meetingEnd({ roomId }, true));
        if (!meeting) return;
        io.to(data.roomId).emit("meeting:started", { ...data, endTime: meeting.endTime });
    };
    const meetingEnd = (data = {}, systemTriggered = false) => {
        const room = RoomsManager.fetchRoom(data.roomId);
        const meeting = room?.currentMeeting;
        if (!meeting?.isActive) return;
        if (!systemTriggered && (!data.callerId || String(data.callerId) !== socketToPlayerId.get(socket.id) ||
            (String(data.callerId) !== meeting.callerId && String(data.callerId) !== String(room.host?.id || "")))) return;

        const results = RoomsManager.meetings.end(data.roomId);
        if (!results) return;
        io.to(data.roomId).emit("meeting:ended", { ...data, results });

        const win = RoomsManager.checkWin(data.roomId);
        if (win !== null) {
            io.to(data.roomId).emit("game:ended", { roomId: data.roomId, isImposter: win });
        }
    };
    const meetingVote = (data = {}) => {
        const socketPlayerId = socketToPlayerId.get(socket.id);
        if (!socketPlayerId || String(data.callerId || "") !== socketPlayerId) return;
        const allVoted = RoomsManager.meetings.vote(data.roomId, data.callerId, data.votedForId);
        if (allVoted === null) return;
        io.to(data.roomId).emit("meeting:voted", data);
        if (allVoted) meetingEnd({ roomId: data.roomId }, true);
    };

    const playerRoleRequest = (data = {}) => {
        const playerId = socketToPlayerId.get(socket.id);
        const requestedId = String(data.playerId || "");
        const roomId = String(data.roomId || "");
        const room = RoomsManager.fetchRoom(roomId);

        // A player can request only their own role through their registered socket.
        if (!playerId || requestedId !== playerId || !room?.started ||
            !room.players[playerId] || !room.imposter) {
            socket.emit("game:role:error", {
                roomId,
                message: "Unable to verify your role for this match."
            });
            return;
        }

        socket.emit("game:role", {
            roomId,
            playerId,
            isImposter: room.imposter === playerId
        });
    };

    // socket.on("player:join", playerJoin); looks useless for now as room:join already does the job
    socket.on("player:move", playerMove);
    socket.on("player:animation", playerAnim);
    socket.on("player:kill", playerKill);
    socket.on("game:role:request", playerRoleRequest);
    socket.on("meeting:start", meetingStart);
    socket.on("meeting:end", meetingEnd);
    socket.on("meeting:vote", meetingVote);
}
