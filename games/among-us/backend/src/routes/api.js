import express from "express";
import { RoomsManager } from "../managers/rooms.manager.js";
import { PlayersManager } from "../managers/players.manager.js";

const router = express.Router();

function serializePlayer(player) {
    if (!player) return null;
    return {
        id: player.id,
        name: player.name,
        roomId: player.roomId,
        state: player.state ? { ...player.state } : null,
        color: player.color,
        isAlive: player.isAlive
    };
}

function serializeRoom(room, includePlayerIds = true) {
    if (!room) return null;

    const players = includePlayerIds
        ? Object.fromEntries(
            Object.entries(room.players || {}).map(([id, player]) => [id, serializePlayer(player)])
        )
        : Object.values(room.players || {}).map(player => ({
            name: player.name,
            color: player.color,
            isAlive: player.isAlive
        }));

    return {
        id: room.id,
        started: Boolean(room.started),
        host: room.host ? {
            ...(includePlayerIds ? { id: room.host.id } : {}),
            name: room.host.name,
            color: room.host.color
        } : null,
        players,
        currentMeeting: room.currentMeeting ? {
            isActive: Boolean(room.currentMeeting.isActive),
            callerId: room.currentMeeting.callerId,
            endTime: room.currentMeeting.endTime
        } : null
    };
}

router.get("/status", (_req, res) => {
    res.send("OK");
});

router.get("/rooms", (_req, res) => {
    res.json(RoomsManager.fetchRooms().map(room => serializeRoom(room, false)));
});

router.get("/player/room/:playerId", (req, res) => {
    const player = PlayersManager.getPlayer(req.params.playerId);
    if (!player) {
        res.status(404).json({ error: "Player not found" });
        return;
    }

    const room = RoomsManager.fetchRoom(player.roomId);
    if (!room || !room.players[player.id]) {
        res.status(404).json({ error: "Room not found" });
        return;
    }

    res.json({
        room: serializeRoom(room, true),
        player: serializePlayer(player)
    });
});

router.get("/rooms/:roomId", (req, res) => {
    const room = RoomsManager.fetchRoom(req.params.roomId);
    if (!room) {
        res.status(404).json({ error: "Room not found" });
        return;
    }
    res.json(serializeRoom(room, false));
});

export default router;
