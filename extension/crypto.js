// IndexedDB can persist a non-extractable CryptoKey across service worker restarts.
// This protects copied queue records, not a compromised browser profile.
const utf8 = new TextEncoder();
let queueKey;
async function getKey(create) {
  if (queueKey) return queueKey;
  const candidate =
    create &&
    (await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, false, [
      "encrypt",
      "decrypt",
    ]));
  const connection = await new Promise((resolve, reject) => {
    const open = indexedDB.open("loquat", 1);
    open.onupgradeneeded = () => open.result.createObjectStore("keys");
    open.onsuccess = () => resolve(open.result);
    open.onerror = () => reject(open.error);
  });
  try {
    queueKey = await new Promise((resolve, reject) => {
      const tx = connection.transaction("keys", "readwrite");
      const keys = tx.objectStore("keys");
      const read = keys.get("queue-v1");
      read.onsuccess = () => {
        if (!read.result && candidate) keys.add(candidate, "queue-v1");
      };
      tx.oncomplete = () => resolve(read.result || candidate);
      tx.onabort = () => reject(tx.error);
    });
    if (!queueKey) throw Error("Missing queue key");
    return queueKey;
  } finally {
    connection.close();
  }
}
function base64(bytes) {
  let text = "";
  for (let i = 0; i < bytes.length; i += 16384)
    text += String.fromCharCode(...bytes.subarray(i, i + 16384));
  return btoa(text);
}
async function sealRecord(id, value) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const body = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv, additionalData: utf8.encode(id) },
    await getKey(true),
    utf8.encode(JSON.stringify(value)),
  );
  return { v: 1, iv: base64(iv), body: base64(new Uint8Array(body)) };
}
async function openRecord(id, record) {
  if (record.v !== 1) throw Error("Unsupported queue record");
  const bytes = (s) => Uint8Array.from(atob(s), (x) => x.charCodeAt(0));
  const data = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: bytes(record.iv), additionalData: utf8.encode(id) },
    await getKey(false),
    bytes(record.body),
  );
  return JSON.parse(new TextDecoder().decode(data));
}
