/**
 * Preloaded into the server (`node -r`) by the tray program. Windows cannot
 * send SIGINT to a process without a console window, so closing the server's
 * stdin is the signal instead. The pipe also closes when the tray program dies,
 * so a server is never left behind unseen.
 */
process.stdin.on('error', () => {});
process.stdin.on('close', () => {
  // No listener yet: the server is still starting and owns nothing to clean up.
  if (!process.emit('SIGINT')) process.exit(0);
});
process.stdin.resume();
