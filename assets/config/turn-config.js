/*
 * VoidForge Studios — Blockcraft TURN relay configuration
 *
 * Add your TURN provider's SHORT-LIVED credentials below.
 * Keep the credential endpoint/provider secret on the server and issue
 * temporary browser credentials (for example, Coturn REST credentials).
 *
 * Do not put a permanent provider API key or admin secret in this file:
 * GitHub Pages files are public and every visitor can read them.
 *
 * Example:
 * window.VOIDFORGE_TURN_SERVERS = [
 *   {
 *     urls: ["turn:turn.example.com:3478?transport=udp", "turns:turn.example.com:5349?transport=tcp"],
 *     username: "temporary-username",
 *     credential: "temporary-password",
 *     credentialType: "password"
 *   }
 * ];
 *
 * Without valid TURN entries, Blockcraft continues to use STUN/direct P2P.
 */
window.VOIDFORGE_TURN_SERVERS = window.VOIDFORGE_TURN_SERVERS || [];
