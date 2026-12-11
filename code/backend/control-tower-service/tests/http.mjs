export function listen(s, port = 0) {
  return new Promise((resolve, reject) => {
    s.once('error', reject);
    s.listen(port, '127.0.0.1', () => {
      s.off('error', reject);
      resolve(`http://127.0.0.1:${s.address().port}`);
    });
  });
}
export function close(s) {
  return new Promise((resolve, reject) => {
    s.close((e) => (e ? reject(e) : resolve()));
    s.closeAllConnections();
  });
}
