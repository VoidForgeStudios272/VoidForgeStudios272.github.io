import {RoomsManager} from "../managers/rooms.manager.js";
import {PlayersManager} from "../managers/players.manager.js";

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
    const playerMove = (data) => {
        // Frontend emits `id`; accept either id or playerId
        const playerId = data.id ?? data.playerId;
        if (!data.roomId || !playerId) return;

        RoomsManager.players.updateState(data.roomId, playerId, { x: data.x, y: data.y, d: data.d });
        PlayersManager.updatePlayerState(playerId, { x: data.x, y: data.y, d: data.d, moving: data.moving });
        io.to(data.roomId).emit("player:moved", data);
    }
    const playerAnim = (data) => {
        io.to(data.roomId).emit("player:animation", data);
    }
    const playerKill = (data = {}) => {
        const roomId = String(data.roomId || "");
        const killerId = String(data.killerId || "");
        const targetId = String(data.playerId || "");
        const room = RoomsManager.fetchRoom(roomId);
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
        const meeting = RoomsManager.meetings.create(data.roomId, data.callerId, ({ roomId }) => meetingEnd({ roomId }, true));
        if (!meeting) return;
        io.to(data.roomId).emit("meeting:started", { ...data, endTime: meeting.endTime });
    };
    const meetingEnd = (data = {}, systemTriggered = false) => {
        const room = RoomsManager.fetchRoom(data.roomId);
        const meeting = room?.currentMeeting;
        if (!meeting?.isActive) return;
        if (!systemTriggered && (!data.callerId || (String(data.callerId) !== meeting.callerId &&
            String(data.callerId) !== String(room.host?.id || "")))) return;

        const results = RoomsManager.meetings.end(data.roomId);
        if (!results) return;
        io.to(data.roomId).emit("meeting:ended", { ...data, results });

        const win = RoomsManager.checkWin(data.roomId);
        if (win !== null) {
            io.to(data.roomId).emit("game:ended", { roomId: data.roomId, isImposter: win });
        }
    };
    const meetingVote = (data = {}) => {
        const allVoted = RoomsManager.meetings.vote(data.roomId, data.callerId, data.votedForId);
        if (allVoted === null) return;
        io.to(data.roomId).emit("meeting:voted", data);
        if (allVoted) meetingEnd({ roomId: data.roomId }, true);
    };

    // socket.on("player:join", playerJoin); looks useless for now as room:join already does the job
    socket.on("player:move", playerMove);
    socket.on("player:animation", playerAnim);
    socket.on("player:kill", playerKill);
    socket.on("meeting:start", meetingStart);
    socket.on("meeting:end", meetingEnd);
    socket.on("meeting:vote", meetingVote);
}
