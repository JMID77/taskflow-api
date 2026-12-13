const MAILPIT_API = 'http://localhost:8025/api/v1';

// Mailpit stocke le mail très vite, mais pas forcément avant notre première lecture :
// on réessaie quelques fois avant d'abandonner.
export async function waitForMail(to: string, attempts = 10) {
  for (let i = 0; i < attempts; i++) {
    const res = await fetch(`${MAILPIT_API}/search?query=${encodeURIComponent(`to:${to}`)}`);
    const data = await res.json();
    if (data.messages?.length > 0) {
      const id = data.messages[0].ID;
      const detail = await fetch(`${MAILPIT_API}/message/${id}`);
      return detail.json();
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  return null;
}