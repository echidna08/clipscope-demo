// 데모 모드 — 백엔드 없이 public/demo-data의 예시 데이터(실제 채널·영상 아님)로 화면을 그린다.
// ① 브라우저 시계를 2026-10-22 21:40(KST)에 고정해 "N시간 전" 같은 상대 시간이 그날 기준으로 나오게 하고
// ② window.fetch를 가로채 /api/* 요청을 정적 JSON으로 돌려준다. 쓰기 요청은 저장하지 않고 성공만 돌려준다.
// ③ 예시 데이터의 유튜브 주소는 실제로 없는 주소라, 눌러도 나가지 않게 막고 안내만 띄운다.
// ④ 결제하기 링크도 데모에는 받는 페이지가 없어, 눌러도 나가지 않게 막고 안내만 띄운다.
//   (App.jsx의 결제하기 주소도 /purchase 대신 #purchase-플랜 으로 바꿔, 링크를 따라가는 수집기가 404를 만나지 않게 했다.)

export const SNAPSHOT_AT = Date.parse("2026-10-22T12:40:00Z");
const DATA = `${import.meta.env.BASE_URL}demo-data/`;

function freezeClock() {
  const RealDate = Date;
  const offset = SNAPSHOT_AT - RealDate.now();
  class DemoDate extends RealDate {
    constructor(...args) {
      if (args.length === 0) super(RealDate.now() + offset);
      else super(...args);
    }
    static now() {
      return RealDate.now() + offset;
    }
  }
  window.Date = DemoDate;
}

const jsonResponse = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json" } });

const readStore = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};
const writeStore = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* 저장 불가 환경은 무시 */
  }
};

const DEMO_USER = { provider: "demo", id: "demo", name: "데모 사용자", email: "", avatar: "" };
const UNSUPPORTED = { error: "데모 버전에서는 이 기능이 동작하지 않아요. 미리 만들어 둔 예시 데이터만 보여드려요." };

export function installDemo() {
  freezeClock();
  // ?view=app&tab=top 처럼 주소로 앱 화면을 바로 연다(앱은 history.state.view === "app"이면 로그인 사용자를 앱으로 복원한다)
  const params = new URLSearchParams(window.location.search);
  if (params.get("view") === "app") {
    window.history.replaceState({ view: "app", tab: params.get("tab") || "dashboard" }, "");
  }
  const hideRibbon = params.get("shot") === "1"; // 스크린샷용
  const realFetch = window.fetch.bind(window);
  const cache = new Map();
  const load = (name) => {
    if (!cache.has(name)) {
      cache.set(
        name,
        realFetch(`${DATA}${name}`).then((r) => (r.ok ? r.json() : null)).catch(() => null),
      );
    }
    return cache.get(name);
  };

  async function trackedPayload() {
    const tracked = readStore("demoTracked", []);
    if (!tracked.length) return { tracked: [] };
    const [top, history] = await Promise.all([load("top-videos.json"), load("video-history.json")]);
    const byId = new Map(((top && top.videos) || []).map((v) => [v.videoId, v]));
    return {
      tracked: tracked.map((t) => {
        const v = byId.get(t.videoId) || {};
        const snaps = (history && history[t.videoId]) || [];
        return {
          videoId: t.videoId,
          title: v.title || t.title || "",
          channelTitle: v.channelTitle || "",
          thumbnail: v.thumbnail || "",
          url: v.url || `https://www.youtube.com/watch?v=${t.videoId}`,
          publishedAt: v.publishedAt || "",
          durationStr: v.durationStr || "",
          addedAt: t.addedAt || "",
          history: snaps,
          viewCount: snaps.length ? snaps[snaps.length - 1].viewCount : v.viewCount || 0,
        };
      }),
    };
  }

  async function route(url, method, body) {
    const p = url.pathname;
    const q = url.searchParams;
    if (method !== "GET") {
      switch (p) {
        case "/api/channel-analysis": {
          const index = (await load("channel-analysis/index.json")) || [];
          const query = String(body.query || "").trim().toLowerCase().replace(/^@/, "");
          const hit =
            index.find((c) => c.channelId === body.channelId) ||
            (query && index.find((c) => c.title.toLowerCase().includes(query) || (c.customUrl || "").toLowerCase().replace(/^@/, "") === query));
          if (!hit) {
            const names = index.slice(0, 6).map((c) => c.title).join(", ");
            return jsonResponse({ error: `데모에는 미리 분석해 둔 채널 ${index.length}곳만 있어요. 예: ${names}` }, 404);
          }
          return jsonResponse(await load(`channel-analysis/${hit.channelId}.json`));
        }
        case "/api/tracked-videos": {
          const videos = Array.isArray(body.videos) ? body.videos : [];
          writeStore("demoTracked", videos.map((v) => ({ videoId: v.videoId, title: v.title || "", addedAt: new Date().toISOString() })));
          return jsonResponse({ ...(await trackedPayload()), snapshotted: 0 });
        }
        case "/api/auth/logout":
          return jsonResponse({ success: true });
        case "/api/usage":
        case "/api/funnel":
        case "/api/user-state":
        case "/api/favorites":
        case "/api/trial-survey":
        case "/api/push/unsubscribe":
          return jsonResponse({ ok: true });
        case "/api/morning-brief":
          return jsonResponse({ enabled: Boolean(body.enabled), email: "demo@example.com" });
        default:
          return jsonResponse(UNSUPPORTED, 400);
      }
    }
    switch (p) {
      case "/api/auth/me":
        return jsonResponse({ user: DEMO_USER, isAdmin: false, userKey: "demo:demo", providers: [] });
      case "/api/config":
        return jsonResponse({
          hasKey: true,
          hasAccess: true,
          freeTier: false,
          previewFree: false,
          expiredAccess: null,
          hasAccessCodesConfigured: true,
          accessPlan: "starter",
          accessKind: "subscription",
          accessExpiresAt: "2026-12-31T14:59:59+00:00",
          accessDailyLimit: null,
          accessDailyUsed: 0,
          maskedKey: "",
          maskedAccessCode: "",
          apiMode: "service",
          groups: [],
        });
      case "/api/user-state": {
        const index = (await load("channel-analysis/index.json")) || [];
        const recent = index.slice(0, 6).map((c) => ({
          channelId: c.channelId,
          title: c.title,
          thumbnail: c.thumbnail,
          subscriberCount: c.subscriberCount,
          scores: c.scores || {},
          analyzedAt: c.analyzedAt,
        }));
        // 기본 니치는 드라마 — 첫 진입에 니치 선택 창이 화면을 가리지 않게. 대시보드 1면의 "내 니치" 버튼으로 바꿀 수 있다
        return jsonResponse({ synced: true, recent, notes: {}, trackedVideos: readStore("demoTracked", []), niche: "drama" });
      }
      case "/api/favorites":
        return jsonResponse({ synced: false, channels: [] });
      case "/api/tracked-videos":
        return jsonResponse(await trackedPayload());
      case "/api/top-videos":
        // 데모 데이터는 한국 쇼츠 보드만 있다. "전체" 필터도 같은 보드를 보여준다.
        if ((q.get("region") || "KR") !== "KR") return jsonResponse({ error: "데모 버전은 한국 보드만 있어요." }, 402);
        return jsonResponse(await load("top-videos.json"));
      case "/api/video-history": {
        const history = (await load("video-history.json")) || {};
        const ids = (q.get("ids") || "").split(",").filter(Boolean);
        return jsonResponse({ history: Object.fromEntries(ids.map((id) => [id, history[id] || []])) });
      }
      case "/api/growth-archive": {
        const index = (await load("growth-archive/index.json")) || { dates: [] };
        const date = index.dates.includes(q.get("date")) ? q.get("date") : index.dates[0];
        const data = date ? await load(`growth-archive/${date}.json`) : null;
        return jsonResponse({ ...(data || { date: "", items: [] }), dates: index.dates });
      }
      case "/api/topic-search": {
        const index = (await load("topic-search/index.json")) || {};
        const word = (q.get("q") || "").trim();
        const key = Object.keys(index).find((w) => w === word) || Object.keys(index).find((w) => word && (w.includes(word) || word.includes(w)));
        if (!key) return jsonResponse({ error: `데모에서는 미리 찾아 둔 소재만 검색돼요. 예: ${Object.keys(index).slice(0, 8).join(", ")}` }, 404);
        return jsonResponse(await load(`topic-search/${index[key]}.json`));
      }
      case "/api/landing-highlights":
      case "/api/landing-discover":
      case "/api/hit-archive":
      case "/api/tag-trends":
      case "/api/trending-topics":
      case "/api/yesterday-recap":
      case "/api/rising-channels":
      case "/api/weekly-report":
      case "/api/channel-events":
      case "/api/discover-channels":
        if (q.get("region") && q.get("region") !== "KR") return jsonResponse({ error: "데모 버전은 한국 데이터만 있어요." }, 402);
        return jsonResponse(await load(`${p.replace("/api/", "")}.json`));
      case "/api/my-orders":
        return jsonResponse({ orders: [] });
      case "/api/trial-survey":
        return jsonResponse({ answered: true, answer: "" });
      case "/api/morning-brief":
        return jsonResponse({ enabled: false, email: "demo@example.com" });
      case "/api/push/public-key":
        return jsonResponse({ enabled: false, publicKey: "" });
      case "/api/groble/claim":
        return jsonResponse({});
      case "/api/quota-usage":
        return jsonResponse({});
      default:
        return jsonResponse(UNSUPPORTED, 404);
    }
  }

  window.fetch = async (input, init = {}) => {
    const url = new URL(typeof input === "string" ? input : input.url, window.location.origin);
    if (url.origin !== window.location.origin || !url.pathname.startsWith("/api/")) return realFetch(input, init);
    const method = (init.method || (typeof input === "object" && input.method) || "GET").toUpperCase();
    let body = {};
    if (init.body && typeof init.body === "string") {
      try {
        body = JSON.parse(init.body);
      } catch {
        body = {};
      }
    }
    return route(url, method, body);
  };

  // 예시 데이터의 영상·채널 주소는 실제로 없는 주소다. 눌러도 유튜브로 나가지 않게 막고 안내만 띄운다.
  // 결제하기(/purchase)는 서비스 서버가 받던 주소라 데모(정적 호스팅)에서는 404가 된다. 같은 방식으로 막는다.
  const blockExampleLink = (event) => {
    const link =
      event.target &&
      event.target.closest &&
      event.target.closest('a[href*="youtube.com/watch"],a[href*="youtube.com/channel/"],a[href^="/purchase"],a[href^="#purchase"]');
    if (!link) return;
    const isPurchase = /^[/#]purchase/.test(link.getAttribute("href") || "");
    event.preventDefault();
    event.stopPropagation();
    let note = document.getElementById("demo-link-note");
    if (!note) {
      note = document.createElement("div");
      note.id = "demo-link-note";
      Object.assign(note.style, {
        position: "fixed",
        left: "50%",
        bottom: "48px",
        transform: "translateX(-50%)",
        zIndex: "10000",
        background: "#000",
        color: "#fff",
        border: "1px solid #fff",
        font: "600 13px/1.4 -apple-system, 'Apple SD Gothic Neo', sans-serif",
        padding: "10px 16px",
        transition: "opacity .2s",
        pointerEvents: "none",
      });
      document.body.appendChild(note);
    }
    note.textContent = isPurchase
      ? "데모라서 결제는 동작하지 않아요 (서비스는 2026.10.22 종료)"
      : "예시 데이터라 실제 유튜브 영상·채널로 연결되지 않아요";
    note.style.opacity = "1";
    clearTimeout(note._t);
    note._t = setTimeout(() => {
      note.style.opacity = "0";
    }, 2200);
  };
  document.addEventListener("click", blockExampleLink, true);
  document.addEventListener("auxclick", blockExampleLink, true);

  // 화면 맨 아래 데모 안내 띠 — 결제·로그인 버튼이 안 되는 이유를 미리 알린다
  const mount = () => {
    if (hideRibbon || document.getElementById("demo-ribbon")) return;
    const bar = document.createElement("div");
    bar.id = "demo-ribbon";
    bar.textContent = "데모 · 예시 데이터(실제 채널·영상 아님) · 결제·로그인·새 분석은 안 돼요";
    Object.assign(bar.style, {
      position: "fixed",
      left: "0",
      right: "0",
      bottom: "0",
      zIndex: "9999",
      background: "#000",
      color: "#fff",
      font: "600 12px/1.4 -apple-system, 'Apple SD Gothic Neo', sans-serif",
      padding: "8px 16px",
      textAlign: "center",
    });
    document.body.appendChild(bar);
    document.body.style.paddingBottom = "34px";
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount);
  else mount();
}
