// Next replaces `server-only` with an empty module in its server bundle.
// The MCP stdio process is a server, and Node has no react-server condition.
module.exports = {};
