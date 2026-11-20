import { onMounted, onUnmounted, ref } from "vue";

const MOBILE_BREAKPOINT = 768;

export function useIsMobile() {
  const query =
    typeof window !== "undefined"
      ? window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT - 1}px)`)
      : null;

  const isMobile = ref(query?.matches ?? false);

  const update = (e?: MediaQueryListEvent) => {
    isMobile.value = e ? e.matches : (query?.matches ?? false);
  };

  onMounted(() => {
    if (!query) return;
    update();
    query.addEventListener("change", update);
  });

  onUnmounted(() => {
    query?.removeEventListener("change", update);
  });

  return isMobile;
}
