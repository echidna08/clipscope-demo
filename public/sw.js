// CLIPSCOPE 백그라운드 알림 서비스 워커.
// 탭이 닫혀 있어도 서버가 보낸 Web Push(가속 중 Shorts)를 브라우저 알림으로 띄운다.
self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch (e) {
    data = { body: event.data ? event.data.text() : "" };
  }
  event.waitUntil(
    self.registration.showNotification(data.title || "CLIPSCOPE", {
      body: data.body || "",
      icon: "/favicon.svg",
      data: { url: data.url || "/" },
    })
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || "/";
  event.waitUntil(clients.openWindow(url));
});
