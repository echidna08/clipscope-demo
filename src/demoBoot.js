import { installDemo } from "./demo.js";

// 다른 모듈보다 먼저 실행돼야 한다 — 시계 고정과 fetch 가로채기가 앱 코드보다 앞서야 해서 첫 import로 둔다
installDemo();
