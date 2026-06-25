self.addEventListener("push", (event) => {
  const data = event.data ? event.data.json() : {};
  const title = data.title || "Diary reminder";
  const options = {
    body: data.body || "Time to write a note.",
    icon: "/next.svg",
    data: { url: data.url || "/journal" },
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = event.notification.data?.url || "/journal";
  event.waitUntil(clients.openWindow(url));
});
