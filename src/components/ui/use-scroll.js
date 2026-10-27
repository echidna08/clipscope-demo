import { useCallback, useEffect, useState } from "react";

// 스크롤 위치가 threshold를 넘었는지 여부 — 랜딩 헤더의 축소(플로팅) 상태 판정용.
export function useScroll(threshold) {
  const [scrolled, setScrolled] = useState(false);

  const onScroll = useCallback(() => {
    setScrolled(window.scrollY > threshold);
  }, [threshold]);

  useEffect(() => {
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [onScroll]);

  // 새로고침 직후 이미 스크롤된 상태일 수 있으므로 첫 렌더에서도 한 번 판정한다.
  useEffect(() => {
    onScroll();
  }, [onScroll]);

  return scrolled;
}
